from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.advance import AdvanceRequest
from app.models.settlement import AdvanceSettlement
from app.models.user import User
from app.schemas.advance import AdvanceRequestCreate, AdvanceSettlementCreate
from app.services import audit_service
from typing import Optional

def create_advance(db: Session, employee_id: int, req: AdvanceRequestCreate) -> AdvanceRequest:
    db_advance = AdvanceRequest(
        employee_id=employee_id,
        requested_amount=req.requested_amount,
        status="PENDING",
        purpose=req.purpose,
        quotation_url=req.quotation_url
    )
    db.add(db_advance)
    db.commit()
    db.refresh(db_advance)
    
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
            f"New Cash Advance Request submitted by {emp_name} (Amount: ₹{req.requested_amount:.2f})."
        )
    
    audit_service.log_action(
        db, employee_id, f"ADVANCE_REQUEST_CREATED: ID {db_advance.id}, Amount: {req.requested_amount}", "ADVANCE"
    )
    return db_advance

def get_advance(db: Session, advance_id: int) -> Optional[AdvanceRequest]:
    adv = db.query(AdvanceRequest).filter(AdvanceRequest.id == advance_id).first()
    if adv:
        emp = db.query(User).filter(User.id == adv.employee_id).first()
        adv.employee_name = emp.full_name if emp else "Unknown User"
    return adv

def get_employee_advances(db: Session, employee_id: int, skip: int = 0, limit: int = 100):
    advs = db.query(AdvanceRequest).filter(AdvanceRequest.employee_id == employee_id).order_by(AdvanceRequest.created_at.desc()).offset(skip).limit(limit).all()
    for adv in advs:
        emp = db.query(User).filter(User.id == adv.employee_id).first()
        adv.employee_name = emp.full_name if emp else "Unknown User"
    return advs

def get_all_advances(db: Session, status_filter: Optional[str] = None, skip: int = 0, limit: int = 100):
    query = db.query(AdvanceRequest)
    if status_filter:
        query = query.filter(AdvanceRequest.status == status_filter.upper())
    advs = query.order_by(AdvanceRequest.created_at.desc()).offset(skip).limit(limit).all()
    for adv in advs:
        emp = db.query(User).filter(User.id == adv.employee_id).first()
        adv.employee_name = emp.full_name if emp else "Unknown User"
    return advs

def submit_settlement(db: Session, employee_id: int, advance_id: int, req: AdvanceSettlementCreate) -> AdvanceSettlement:
    advance = db.query(AdvanceRequest).filter(AdvanceRequest.id == advance_id).first()
    if not advance:
        raise HTTPException(status_code=404, detail="Advance request not found")
    if advance.employee_id != employee_id:
        raise HTTPException(status_code=403, detail="Not authorized to settle this request")
    if advance.status != "PAID":
        raise HTTPException(status_code=400, detail="Only PAID advance requests can be settled")
    
    # Check if a settlement already exists
    existing = db.query(AdvanceSettlement).filter(AdvanceSettlement.advance_id == advance_id).first()
    if existing:
        db.delete(existing)
        db.commit()

    # If there is a previous pending automated claim for this advance, delete it to prevent duplicates
    from app.models.expense import ExpenseClaim
    from app.models.expense_item import ExpenseItem
    from app.models.receipt import Receipt
    import datetime

    existing_claim = db.query(ExpenseClaim).join(ExpenseItem).filter(
        ExpenseClaim.employee_id == employee_id,
        ExpenseClaim.status == "PENDING",
        ExpenseItem.description == f"Reimbursement for excess spent on Cash Advance #{advance_id}"
    ).first()
    if existing_claim:
        db.delete(existing_claim)
        db.commit()

    # Balance = requested_amount (or approved_amount) - actual_amount
    base_amount = float(advance.approved_amount or advance.requested_amount)
    balance = base_amount - req.actual_amount

    settlement = AdvanceSettlement(
        advance_id=advance_id,
        actual_amount=req.actual_amount,
        balance_amount=balance,
        status="PENDING_VERIFICATION",
        receipt_url=req.receipt_url
    )
    db.add(settlement)
    
    # Automatically generate a reimbursement claim if spent amount exceeds disbursed advance
    if balance < 0:
        excess_amount = abs(balance)
        claim = ExpenseClaim(
            employee_id=employee_id,
            total_amount=excess_amount,
            status="PENDING",
            is_draft=False
        )
        db.add(claim)
        db.flush()  # Generate claim ID

        item = ExpenseItem(
            claim_id=claim.id,
            vendor="Various (Settlement)",
            amount=excess_amount,
            date=datetime.date.today(),
            category="OTHER",
            description=f"Reimbursement for excess spent on Cash Advance #{advance_id}"
        )
        db.add(item)

        if req.receipt_url:
            receipt = Receipt(
                expense_id=claim.id,
                file_url=req.receipt_url
            )
            db.add(receipt)

        audit_service.log_action(
            db, employee_id, f"AUTOMATED_REIMBURSEMENT_CLAIM_CREATED: Claim ID {claim.id}, Amount: {excess_amount} (Excess from Advance #{advance_id})", "EXPENSE"
        )

    advance.status = "SETTLEMENT_PENDING"
    db.commit()
    db.refresh(settlement)
    
    audit_service.log_action(
        db, employee_id, f"ADVANCE_SETTLEMENT_SUBMITTED: ID {settlement.id}, Actual: {req.actual_amount}, Balance: {balance}", "ADVANCE"
    )
    return settlement

