from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.models.user import User
from app.models.pre_approval import PreApproval
from app.middleware.role_guard import RoleGuard
from app.services import manager_service, approval_service, audit_service, notification_service
from app.schemas.manager import ManagerApprovalAction, TeamMemberResponse
from app.schemas.approval import ApprovalSubmit

router = APIRouter(
    prefix="/manager",
    tags=["Manager Portal"],
    dependencies=[Depends(RoleGuard(["MANAGER"]))]
)

@router.get("/dashboard/stats")
def get_dashboard_stats(current_user: User = Depends(RoleGuard(["MANAGER"])), db: Session = Depends(get_db)):
    return manager_service.get_manager_stats(db, current_user.id)

@router.get("/approvals/pending")
def get_pending_requests(current_user: User = Depends(RoleGuard(["MANAGER"])), db: Session = Depends(get_db)):
    return manager_service.get_pending_requests(db, current_user.id)

@router.get("/team", response_model=List[TeamMemberResponse])
def get_team_members(current_user: User = Depends(RoleGuard(["MANAGER"])), db: Session = Depends(get_db)):
    return manager_service.get_team_members(db, current_user.id)

@router.get("/expenses")
def get_team_expenses(
    employee_id: Optional[int] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    current_user: User = Depends(RoleGuard(["MANAGER"])),
    db: Session = Depends(get_db)
):
    return manager_service.get_team_expenses(db, current_user.id, employee_id, category, status)

@router.post("/approvals/{request_type}/{request_id}/action")
def process_approval_action(
    request_type: str,
    request_id: int,
    action: ManagerApprovalAction,
    current_user: User = Depends(RoleGuard(["MANAGER"])),
    db: Session = Depends(get_db)
):
    req_type = request_type.lower().replace("-", "_")
    
    if req_type == "pre_approval":
        # Pre-approval action
        pre = db.query(PreApproval).filter(PreApproval.id == request_id).first()
        if not pre:
            raise HTTPException(status_code=404, detail="Pre-approval request not found")
        if pre.status not in ["SUBMITTED", "UNDER_REVIEW", "AWAITING_CLARIFICATION"]:
            raise HTTPException(status_code=400, detail="Request must be in SUBMITTED, UNDER_REVIEW, or AWAITING_CLARIFICATION state")
            
        action_type = action.status.upper()
        if action_type == "CLARIFICATION":
            status_str = "AWAITING_CLARIFICATION"
        else:
            status_str = "APPROVED" if action_type == "APPROVED" else "REJECTED"
            
        pre.status = status_str
        
        # Create Approval record
        from app.models.approval import Approval
        db_approval = Approval(
            reference_id=request_id,
            reference_type="PRE_APPROVAL",
            approver_id=current_user.id,
            status=action_type,
            remarks=action.remarks
        )
        db.add(db_approval)
        
        # Write response comment
        if action.remarks:
            from app.models.comment import Comment
            db_comment = Comment(
                reference_id=request_id,
                reference_type="PRE_APPROVAL",
                user_id=current_user.id,
                comment_text=f"CLARIFICATION REQUEST: {action.remarks}" if action_type == "CLARIFICATION" else action.remarks
            )
            db.add(db_comment)
            
        db.commit()
        
        # Notify employee
        notification_service.create_notification(
            db, pre.employee_id, f"Your Pre-Approval Request '{pre.title}' status set to {status_str} by Manager."
        )
        audit_service.log_action(db, current_user.id, f"PRE_APPROVAL_ACTION: ID {request_id} status set to {status_str}", "APPROVAL")
        return {"message": f"Pre-approval successfully set to {status_str.lower()}"}
        
    elif req_type == "expense":
        # Expense Claim action
        submit_data = ApprovalSubmit(
            status=action.status.upper(),
            remarks=action.remarks
        )
        approval_service.approve_expense_claim(db, request_id, current_user.id, current_user.role, submit_data)
        return {"message": f"Expense claim successfully {action.status.lower()}"}
        
    elif req_type == "advance":
        # Advance request action
        submit_data = ApprovalSubmit(
            status=action.status.upper(),
            remarks=action.remarks,
            approved_amount=action.approved_amount
        )
        approval_service.approve_advance_request(db, request_id, current_user.id, current_user.role, submit_data)
        return {"message": f"Advance request successfully {action.status.lower()}"}
        
    else:
        raise HTTPException(status_code=400, detail="Invalid request type. Must be pre_approval, expense, or advance")

@router.get("/expenses/approved")
def get_approved_expenses(current_user: User = Depends(RoleGuard(["MANAGER"])), db: Session = Depends(get_db)):
    return manager_service.get_approved_expenses(db, current_user.id)

@router.get("/advances")
def get_team_advances(
    employee_id: Optional[int] = None,
    status: Optional[str] = None,
    current_user: User = Depends(RoleGuard(["MANAGER"])),
    db: Session = Depends(get_db)
):
    return manager_service.get_team_advances(db, current_user.id, employee_id, status)

@router.get("/pre-approvals")
def get_team_pre_approvals(
    employee_id: Optional[int] = None,
    status: Optional[str] = None,
    current_user: User = Depends(RoleGuard(["MANAGER"])),
    db: Session = Depends(get_db)
):
    return manager_service.get_team_pre_approvals(db, current_user.id, employee_id, status)
