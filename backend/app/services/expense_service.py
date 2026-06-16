from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.expense import ExpenseClaim
from app.models.expense_item import ExpenseItem
from app.models.receipt import Receipt
from app.models.user import User
from app.schemas.expense import ExpenseClaimCreate
from app.services import audit_service
from typing import List, Optional

def create_claim(db: Session, employee_id: int, claim_data: ExpenseClaimCreate, receipt_urls: List[str] = None) -> ExpenseClaim:
    total = sum(item.amount for item in claim_data.items)
    
    db_claim = ExpenseClaim(
        employee_id=employee_id,
        total_amount=total,
        status="PENDING"
    )
    db.add(db_claim)
    db.commit()
    db.refresh(db_claim)
    
    # Add items
    for item in claim_data.items:
        db_item = ExpenseItem(
            claim_id=db_claim.id,
            vendor=item.vendor,
            amount=item.amount,
            date=item.date,
            category=item.category.upper(),
            description=item.description
        )
        db.add(db_item)
        
    # Add receipts
    if receipt_urls:
        for url in receipt_urls:
            db_receipt = Receipt(
                expense_id=db_claim.id,
                file_url=url
            )
            db.add(db_receipt)
            
    db.commit()
    db.refresh(db_claim)
    
    # Notify managers
    employee = db.query(User).filter(User.id == employee_id).first()
    emp_name = employee.full_name if employee else "An employee"
    
    managers_to_notify = []
    if employee and employee.manager_id:
        managers_to_notify.append(employee.manager_id)
    else:
        managers = db.query(User).filter(User.role == "MANAGER", User.is_active == True).all()
        managers_to_notify = [m.id for m in managers]
        
    from app.services import notification_service
    for mgr_id in managers_to_notify:
        notification_service.create_notification(
            db,
            mgr_id,
            f"New Reimbursement Claim submitted by {emp_name} (Total: ₹{total:.2f})."
        )
    
    audit_service.log_action(db, employee_id, f"EXPENSE_CLAIM_CREATED: ID {db_claim.id}, Amount: {total}", "EXPENSE")
    return db_claim

def get_claim(db: Session, claim_id: int) -> Optional[ExpenseClaim]:
    claim = db.query(ExpenseClaim).filter(ExpenseClaim.id == claim_id).first()
    if claim:
        # Resolve employee name dynamically
        emp = db.query(User).filter(User.id == claim.employee_id).first()
        claim.employee_name = emp.full_name if emp else "Unknown User"
    return claim

def get_employee_claims(db: Session, employee_id: int, skip: int = 0, limit: int = 100):
    claims = db.query(ExpenseClaim).filter(ExpenseClaim.employee_id == employee_id).order_by(ExpenseClaim.created_at.desc()).offset(skip).limit(limit).all()
    for claim in claims:
        emp = db.query(User).filter(User.id == claim.employee_id).first()
        claim.employee_name = emp.full_name if emp else "Unknown User"
    return claims

def get_all_claims(db: Session, status_filter: Optional[str] = None, skip: int = 0, limit: int = 100):
    query = db.query(ExpenseClaim)
    if status_filter:
        query = query.filter(ExpenseClaim.status == status_filter.upper())
    claims = query.order_by(ExpenseClaim.created_at.desc()).offset(skip).limit(limit).all()
    for claim in claims:
        emp = db.query(User).filter(User.id == claim.employee_id).first()
        claim.employee_name = emp.full_name if emp else "Unknown User"
    return claims

def delete_claim(db: Session, claim_id: int, user_id: int) -> bool:
    claim = db.query(ExpenseClaim).filter(ExpenseClaim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Expense claim not found")
    if claim.employee_id != user_id:
        raise HTTPException(status_code=403, detail="Not authorized to delete this claim")
    if claim.status != "PENDING":
        raise HTTPException(status_code=400, detail="Cannot delete a claim that is already processed")
    
    db.delete(claim)
    db.commit()
    audit_service.log_action(db, user_id, f"EXPENSE_CLAIM_DELETED: ID {claim_id}", "EXPENSE")
    return True
