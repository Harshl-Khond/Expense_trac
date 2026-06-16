from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.pre_approval import PreApprovalCreate, PreApprovalResponse
from app.models.pre_approval import PreApproval
from app.models.user import User
from app.middleware.role_guard import get_current_user, RoleGuard
from app.services import audit_service, notification_service
from typing import List, Optional

router = APIRouter(prefix="/pre-approvals", tags=["Pre-Approvals"])

@router.post("/", response_model=PreApprovalResponse, status_code=status.HTTP_201_CREATED)
def create_pre_approval_request(
    req: PreApprovalCreate,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    pre = PreApproval(
        employee_id=current_user.id,
        title=req.title,
        estimated_amount=req.estimated_amount,
        purpose=req.purpose,
        status="SUBMITTED",
        quotation_url=req.quotation_url
    )
    db.add(pre)
    db.commit()
    db.refresh(pre)
    
    # Notify managers
    employee = db.query(User).filter(User.id == current_user.id).first()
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
            f"New Pre-Approval Request submitted by {emp_name}: \"{req.title}\" (Est. Budget: ₹{req.estimated_amount:.2f})."
        )
        
    audit_service.log_action(db, current_user.id, f"PRE_APPROVAL_SUBMITTED: ID {pre.id}", "EXPENSE")
    return pre

@router.get("/my", response_model=List[PreApprovalResponse])
def get_my_pre_approvals(
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    return db.query(PreApproval).filter(PreApproval.employee_id == current_user.id).order_by(PreApproval.created_at.desc()).all()

@router.get("/", response_model=List[PreApprovalResponse])
def get_all_pre_approvals(
    current_user: User = Depends(RoleGuard(["MANAGER", "FINANCE", "ADMIN"])),
    db: Session = Depends(get_db)
):
    return db.query(PreApproval).order_by(PreApproval.created_at.desc()).all()

@router.put("/{pre_id}", response_model=PreApprovalResponse)
def update_pre_approval_request(
    pre_id: int,
    req: PreApprovalCreate,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    pre = db.query(PreApproval).filter(PreApproval.id == pre_id, PreApproval.employee_id == current_user.id).first()
    if not pre:
        raise HTTPException(status_code=404, detail="Request not found")
    if pre.status != "DRAFT":
        raise HTTPException(status_code=400, detail="Only DRAFT pre-approvals can be modified")
        
    pre.title = req.title
    pre.estimated_amount = req.estimated_amount
    pre.purpose = req.purpose
    pre.quotation_url = req.quotation_url
    db.commit()
    db.refresh(pre)
    return pre

@router.post("/{pre_id}/submit", response_model=PreApprovalResponse)
def submit_pre_approval(
    pre_id: int,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    pre = db.query(PreApproval).filter(PreApproval.id == pre_id, PreApproval.employee_id == current_user.id).first()
    if not pre:
        raise HTTPException(status_code=404, detail="Request not found")
    if pre.status != "DRAFT":
        raise HTTPException(status_code=400, detail="Only DRAFT requests can be submitted")
        
    pre.status = "SUBMITTED"
    db.commit()
    db.refresh(pre)
    audit_service.log_action(db, current_user.id, f"PRE_APPROVAL_SUBMITTED: ID {pre_id}", "EXPENSE")
    return pre

@router.post("/{pre_id}/approve", response_model=PreApprovalResponse)
def action_pre_approval(
    pre_id: int,
    approve: bool,
    current_user: User = Depends(RoleGuard(["MANAGER"])),
    db: Session = Depends(get_db)
):
    pre = db.query(PreApproval).filter(PreApproval.id == pre_id).first()
    if not pre:
        raise HTTPException(status_code=404, detail="Request not found")
    if pre.status != "SUBMITTED":
        raise HTTPException(status_code=400, detail="Request must be in SUBMITTED state")
        
    status_str = "APPROVED" if approve else "REJECTED"
    pre.status = status_str
    db.commit()
    db.refresh(pre)
    
    # Notify employee
    notification_service.create_notification(
        db, pre.employee_id, f"Your Pre-Approval Request '{pre.title}' has been {status_str} by Manager."
    )
    
    audit_service.log_action(db, current_user.id, f"PRE_APPROVAL_ACTION: ID {pre_id} status set to {status_str}", "APPROVAL")
    return pre
