from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.models.approval import Approval
from app.models.expense import ExpenseClaim
from app.models.advance import AdvanceRequest
from app.models.settlement import AdvanceSettlement
from app.models.user import User
from app.schemas.approval import ApprovalSubmit
from app.services import audit_service, notification_service
from typing import List

def approve_expense_claim(db: Session, claim_id: int, approver_id: int, approver_role: str, req: ApprovalSubmit) -> Approval:
    claim = db.query(ExpenseClaim).filter(ExpenseClaim.id == claim_id).first()
    if not claim:
        raise HTTPException(status_code=404, detail="Expense claim not found")
        
    action_type = req.status.upper() # APPROVED or REJECTED
    
    if approver_role == "MANAGER":
        if claim.status not in ["PENDING", "UNDER_REVIEW", "AWAITING_CLARIFICATION"]:
            raise HTTPException(status_code=400, detail="Claim must be PENDING, UNDER_REVIEW, or AWAITING_CLARIFICATION for manager approval")
        if action_type == "CLARIFICATION":
            claim.status = "AWAITING_CLARIFICATION"
            if req.remarks:
                from app.models.comment import Comment
                db_comment = Comment(
                    reference_id=claim_id,
                    reference_type="EXPENSE",
                    user_id=approver_id,
                    comment_text=f"CLARIFICATION REQUEST: {req.remarks}"
                )
                db.add(db_comment)
        else:
            if action_type == "APPROVED":
                # Check if this is an automated settlement excess claim
                is_excess_claim = False
                for item in claim.items:
                    if item.description and item.description.startswith("Reimbursement for excess spent on Cash Advance #"):
                        try:
                            parts = item.description.split("#")
                            adv_id = int(parts[-1].strip())
                            from app.models.settlement import AdvanceSettlement
                            settlement = db.query(AdvanceSettlement).filter(
                                AdvanceSettlement.advance_id == adv_id,
                                AdvanceSettlement.status == "VERIFIED"
                            ).first()
                            if settlement:
                                is_excess_claim = True
                                break
                        except Exception:
                            pass
                
                claim.status = "VERIFIED_BY_FINANCE" if is_excess_claim else "APPROVED_BY_MANAGER"
            else:
                claim.status = "REJECTED_BY_MANAGER"
    elif approver_role == "FINANCE":
        if claim.status not in ["PENDING", "APPROVED_BY_MANAGER", "UNDER_REVIEW"]:
            raise HTTPException(status_code=400, detail="Claim must be PENDING, APPROVED_BY_MANAGER or UNDER_REVIEW for finance verification")
        claim.status = "VERIFIED_BY_FINANCE" if action_type == "APPROVED" else "REJECTED_BY_FINANCE"
    else:
        raise HTTPException(status_code=403, detail="Role not authorized to approve expense claims")

    db_approval = Approval(
        reference_id=claim_id,
        reference_type="EXPENSE",
        approver_id=approver_id,
        status=action_type,
        remarks=req.remarks
    )
    db.add(db_approval)
    db.commit()
    db.refresh(db_approval)

    # Notify employee
    notif_msg = f"Your Expense Claim #{claim_id} has been {action_type.lower()} by {approver_role.title()}. Remarks: {req.remarks or 'None'}"
    notification_service.create_notification(db, claim.employee_id, notif_msg)

    audit_service.log_action(
        db, approver_id, f"EXPENSE_CLAIM_ACTION: ID {claim_id}, Status: {claim.status}, Remarks: {req.remarks}", "APPROVAL"
    )
    return db_approval

def approve_advance_request(db: Session, advance_id: int, approver_id: int, approver_role: str, req: ApprovalSubmit) -> Approval:
    advance = db.query(AdvanceRequest).filter(AdvanceRequest.id == advance_id).first()
    if not advance:
        raise HTTPException(status_code=404, detail="Advance request not found")
        
    action_type = req.status.upper() # APPROVED or REJECTED
    
    if approver_role not in ["MANAGER", "FINANCE"]:
        raise HTTPException(status_code=403, detail="Only managers or finance can approve advance requests")
        
    if advance.status not in ["PENDING", "UNDER_REVIEW", "AWAITING_CLARIFICATION"]:
        raise HTTPException(status_code=400, detail="Advance request must be PENDING, UNDER_REVIEW, or AWAITING_CLARIFICATION")
        
    if action_type == "CLARIFICATION":
        advance.status = "AWAITING_CLARIFICATION"
        if req.remarks:
            from app.models.comment import Comment
            db_comment = Comment(
                reference_id=advance_id,
                reference_type="ADVANCE",
                user_id=approver_id,
                comment_text=f"CLARIFICATION REQUEST: {req.remarks}"
            )
            db.add(db_comment)
    elif action_type == "APPROVED":
        # Managers/Finance can specify a different approved amount, otherwise defaults to requested
        app_amount = req.approved_amount if req.approved_amount is not None else advance.requested_amount
        advance.approved_amount = app_amount
        advance.status = "APPROVED_BY_MANAGER"
    else:
        advance.status = "REJECTED_BY_MANAGER"

    db_approval = Approval(
        reference_id=advance_id,
        reference_type="ADVANCE",
        approver_id=approver_id,
        status=action_type,
        remarks=req.remarks
    )
    db.add(db_approval)
    db.commit()
    db.refresh(db_approval)

    # Notify employee
    notif_msg = f"Your Cash Advance Request #{advance_id} has been {action_type.lower()} by Manager. Remarks: {req.remarks or 'None'}"
    notification_service.create_notification(db, advance.employee_id, notif_msg)

    audit_service.log_action(
        db, approver_id, f"ADVANCE_REQUEST_ACTION: ID {advance_id}, Status: {advance.status}, Remarks: {req.remarks}", "APPROVAL"
    )
    return db_approval

def verify_advance_settlement(db: Session, settlement_id: int, approver_id: int, approver_role: str, req: ApprovalSubmit) -> Approval:
    settlement = db.query(AdvanceSettlement).filter(AdvanceSettlement.id == settlement_id).first()
    if not settlement:
        raise HTTPException(status_code=404, detail="Settlement not found")
        
    if approver_role != "FINANCE":
        raise HTTPException(status_code=403, detail="Only FINANCE role can verify advance settlements")
        
    if settlement.status != "PENDING_VERIFICATION":
        raise HTTPException(status_code=400, detail="Settlement must be PENDING_VERIFICATION")
        
    advance = db.query(AdvanceRequest).filter(AdvanceRequest.id == settlement.advance_id).first()
    
    action_type = req.status.upper() # APPROVED (VERIFIED) or REJECTED
    
    if action_type == "APPROVED":
        settlement.status = "VERIFIED"
        if advance:
            advance.status = "SETTLED"
            
            # Transition any associated manager-approved excess claims directly to VERIFIED_BY_FINANCE
            from app.models.expense import ExpenseClaim
            from app.models.expense_item import ExpenseItem
            
            excess_claim = db.query(ExpenseClaim).join(ExpenseItem).filter(
                ExpenseClaim.employee_id == advance.employee_id,
                ExpenseClaim.status == "APPROVED_BY_MANAGER",
                ExpenseItem.description == f"Reimbursement for excess spent on Cash Advance #{advance.id}"
            ).first()
            if excess_claim:
                excess_claim.status = "VERIFIED_BY_FINANCE"
    else:
        settlement.status = "REJECTED"
        if advance:
            advance.status = "PAID" # Revert to paid so employee can settle again
            
            # Clean up/delete any pending/approved excess claim since the settlement is rejected
            from app.models.expense import ExpenseClaim
            from app.models.expense_item import ExpenseItem
            
            existing_claim = db.query(ExpenseClaim).join(ExpenseItem).filter(
                ExpenseClaim.employee_id == advance.employee_id,
                ExpenseClaim.status.in_(["PENDING", "APPROVED_BY_MANAGER"]),
                ExpenseItem.description == f"Reimbursement for excess spent on Cash Advance #{advance.id}"
            ).first()
            if existing_claim:
                db.delete(existing_claim)
            
    db_approval = Approval(
        reference_id=settlement.id,
        reference_type="SETTLEMENT",
        approver_id=approver_id,
        status="VERIFIED" if action_type == "APPROVED" else "REJECTED",
        remarks=req.remarks
    )
    db.add(db_approval)
    db.commit()
    db.refresh(db_approval)

    # Notify employee
    notif_msg = f"Your Settlement for Advance Request #{advance.id} was verified (Status: {settlement.status.title()}). Remarks: {req.remarks or 'None'}"
    notification_service.create_notification(db, advance.employee_id, notif_msg)

    audit_service.log_action(
        db, approver_id, f"SETTLEMENT_ACTION: ID {settlement.id}, Status: {settlement.status}, Remarks: {req.remarks}", "APPROVAL"
    )
    return db_approval

def get_approvals_for_reference(db: Session, ref_id: int, ref_type: str) -> List[Approval]:
    approvals = db.query(Approval).filter(
        Approval.reference_id == ref_id,
        Approval.reference_type == ref_type.upper()
    ).order_by(Approval.created_at.asc()).all()
    for app in approvals:
        usr = db.query(User).filter(User.id == app.approver_id).first()
        app.approver_name = usr.full_name if usr else "System"
    return approvals
