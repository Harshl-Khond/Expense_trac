from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.approval import ApprovalSubmit, ApprovalResponse
from app.models.user import User
from app.models.comment import Comment
from app.middleware.role_guard import get_current_user, RoleGuard
from app.services import approval_service
from typing import List

router = APIRouter(prefix="/approvals", tags=["Approvals"])

@router.post("/expenses/{claim_id}", response_model=ApprovalResponse)
def approve_expense_claim_endpoint(
    claim_id: int,
    req: ApprovalSubmit,
    current_user: User = Depends(RoleGuard(["MANAGER", "FINANCE"])),
    db: Session = Depends(get_db)
):
    return approval_service.approve_expense_claim(
        db, claim_id, current_user.id, current_user.role, req
    )

@router.post("/advances/{advance_id}", response_model=ApprovalResponse)
def approve_advance_request_endpoint(
    advance_id: int,
    req: ApprovalSubmit,
    current_user: User = Depends(RoleGuard(["MANAGER", "FINANCE"])),
    db: Session = Depends(get_db)
):
    return approval_service.approve_advance_request(
        db, advance_id, current_user.id, current_user.role, req
    )

@router.post("/settlements/{settlement_id}", response_model=ApprovalResponse)
def verify_settlement_endpoint(
    settlement_id: int,
    req: ApprovalSubmit,
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    return approval_service.verify_advance_settlement(
        db, settlement_id, current_user.id, current_user.role, req
    )

@router.get("/history/{ref_type}/{ref_id}", response_model=List[ApprovalResponse])
def get_approval_history(
    ref_type: str,
    ref_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if ref_type.upper() not in ["EXPENSE", "ADVANCE", "SETTLEMENT"]:
        raise HTTPException(status_code=400, detail="Invalid reference type")
    return approval_service.get_approvals_for_reference(db, ref_id, ref_type)

@router.get("/comments/{ref_type}/{ref_id}")
def get_comments(
    ref_type: str,
    ref_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    comments = db.query(Comment).filter(
        Comment.reference_id == ref_id,
        Comment.reference_type == ref_type.upper()
    ).order_by(Comment.created_at.asc()).all()
    
    for comm in comments:
        usr = db.query(User).filter(User.id == comm.user_id).first()
        comm.user_name = usr.full_name if usr else "System"
        
    return comments

@router.post("/comments/{ref_type}/{ref_id}")
def add_comment(
    ref_type: str,
    ref_id: int,
    comment_text: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role == "EMPLOYEE":
        # Transition status back
        from app.models.pre_approval import PreApproval
        from app.models.expense import ExpenseClaim
        from app.models.advance import AdvanceRequest
        from app.models.settlement import AdvanceSettlement
        from app.models.approval import Approval
        
        target_status = "UNDER_REVIEW"
        is_finance_stage = False
        
        if ref_type.upper() == "PRE_APPROVAL":
            pre = db.query(PreApproval).filter(PreApproval.id == ref_id, PreApproval.employee_id == current_user.id).first()
            if not pre:
                raise HTTPException(status_code=404, detail="Pre-approval request not found")
            pre.status = "UNDER_REVIEW"
            target_status = "UNDER_REVIEW"
            
        elif ref_type.upper() == "EXPENSE":
            claim = db.query(ExpenseClaim).filter(ExpenseClaim.id == ref_id, ExpenseClaim.employee_id == current_user.id).first()
            if not claim:
                raise HTTPException(status_code=404, detail="Expense claim not found")
            
            # If already approved by manager, return to Finance stage
            mgr_approval = db.query(Approval).filter(
                Approval.reference_id == ref_id,
                Approval.reference_type == "EXPENSE",
                Approval.status == "APPROVED"
            ).first()
            if mgr_approval:
                claim.status = "APPROVED_BY_MANAGER"
                target_status = "APPROVED_BY_MANAGER"
                is_finance_stage = True
            else:
                claim.status = "UNDER_REVIEW"
                target_status = "UNDER_REVIEW"
                
        elif ref_type.upper() == "ADVANCE":
            adv = db.query(AdvanceRequest).filter(AdvanceRequest.id == ref_id, AdvanceRequest.employee_id == current_user.id).first()
            if not adv:
                raise HTTPException(status_code=404, detail="Advance request not found")
            
            mgr_approval = db.query(Approval).filter(
                Approval.reference_id == ref_id,
                Approval.reference_type == "ADVANCE",
                Approval.status == "APPROVED"
            ).first()
            if mgr_approval:
                adv.status = "APPROVED_BY_MANAGER"
                target_status = "APPROVED_BY_MANAGER"
                is_finance_stage = True
            else:
                adv.status = "UNDER_REVIEW"
                target_status = "UNDER_REVIEW"
                
        elif ref_type.upper() == "SETTLEMENT":
            settlement = db.query(AdvanceSettlement).join(AdvanceRequest).filter(
                AdvanceSettlement.id == ref_id,
                AdvanceRequest.employee_id == current_user.id
            ).first()
            if not settlement:
                raise HTTPException(status_code=404, detail="Settlement record not found")
            
            settlement.status = "PENDING_VERIFICATION"
            target_status = "PENDING_VERIFICATION"
            is_finance_stage = True
            
            # Revert parent advance to SETTLEMENT_PENDING
            adv = db.query(AdvanceRequest).filter(AdvanceRequest.id == settlement.advance_id).first()
            if adv:
                adv.status = "SETTLEMENT_PENDING"
                
        # Write response comment
        resp_comment = Comment(
            reference_id=ref_id,
            reference_type=ref_type.upper(),
            user_id=current_user.id,
            comment_text=f"CLARIFICATION RESPONSE: {comment_text}"
        )
        db.add(resp_comment)
        
        # Notify appropriate team
        from app.services import notification_service
        friendly_ref_type = "Pre-Approval" if ref_type.upper() == "PRE_APPROVAL" else ref_type.capitalize()
        
        if is_finance_stage:
            # Notify Finance
            finance_users = db.query(User).filter(User.role == "FINANCE", User.is_active == True).all()
            for f_user in finance_users:
                notification_service.create_notification(
                    db,
                    f_user.id,
                    f"Clarification response submitted by {current_user.full_name} for {friendly_ref_type} #{ref_id}."
                )
        else:
            # Notify Managers
            managers_to_notify = []
            if current_user.manager_id:
                managers_to_notify.append(current_user.manager_id)
            else:
                managers = db.query(User).filter(User.role == "MANAGER", User.is_active == True).all()
                managers_to_notify = [m.id for m in managers]
                
            for mgr_id in managers_to_notify:
                notification_service.create_notification(
                    db,
                    mgr_id,
                    f"Clarification response submitted by {current_user.full_name} for {friendly_ref_type} #{ref_id}."
                )
                
        db.commit()
        return {"message": "Clarification response submitted successfully"}
    else:
        db_comment = Comment(
            reference_id=ref_id,
            reference_type=ref_type.upper(),
            user_id=current_user.id,
            comment_text=comment_text
        )
        db.add(db_comment)
        db.commit()
        db.refresh(db_comment)
        db_comment.user_name = current_user.full_name
        return db_comment
