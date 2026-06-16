from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, desc
from app.core.database import get_db
from app.models.user import User
from app.models.audit_log import AuditLog
from app.models.expense import ExpenseClaim
from app.models.advance import AdvanceRequest
from app.models.settlement import AdvanceSettlement
from app.models.payment import Payment
from app.models.comment import Comment
from app.models.approval import Approval
from app.models.finance_remarks import FinanceRemark
from app.models.payment_batches import PaymentBatch
from app.models.recovery_tracking import RecoveryTracking
from app.middleware.role_guard import RoleGuard, get_current_user
from app.services import finance_service, notification_service, audit_service
from app.schemas.finance import (
    FinanceRemarkCreate, FinanceRemarkResponse,
    PaymentBatchCreate, PaymentBatchResponse,
    RecoveryTrackingResponse, FinanceDashboardStats
)
from typing import List, Dict, Any, Optional
import datetime

router = APIRouter(prefix="/finance", tags=["Finance"])

@router.get("/dashboard/stats", response_model=FinanceDashboardStats)
def get_dashboard_stats(
    current_user: User = Depends(RoleGuard(["FINANCE", "ADMIN"])),
    db: Session = Depends(get_db)
):
    return finance_service.get_finance_dashboard_stats(db)

@router.get("/verification/{req_type}")
def get_verification_requests(
    req_type: str,
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    req_type = req_type.lower()
    
    if req_type == "reimbursements":
        # Claims that are approved by manager
        claims = db.query(ExpenseClaim).filter(ExpenseClaim.status == "APPROVED_BY_MANAGER").all()
        res = []
        for c in claims:
            emp = db.query(User).filter(User.id == c.employee_id).first()
            # Fetch bank details
            from app.models.bank_profile import UserBankProfile
            bank = db.query(UserBankProfile).filter(UserBankProfile.user_id == c.employee_id).first()
            
            items = [{
                "id": it.id,
                "vendor": it.vendor,
                "amount": float(it.amount),
                "date": it.date,
                "category": it.category,
                "description": it.description
            } for it in c.items]
            
            receipts = [r.file_url for r in c.receipts]
            
            res.append({
                "id": c.id,
                "employee_name": emp.full_name if emp else "Unknown",
                "employee_email": emp.email if emp else "",
                "total_amount": float(c.total_amount),
                "status": c.status,
                "created_at": c.created_at,
                "bank_details": {
                    "bank_name": bank.bank_name if bank else "",
                    "account_number": bank.account_number if bank else "",
                    "ifsc_code": bank.ifsc_code if bank else "",
                    "upi_id": bank.upi_id if bank else ""
                } if bank else None,
                "items": items,
                "receipts": receipts
            })
        return res

    elif req_type == "advances":
        # Advances that are approved by manager
        advances = db.query(AdvanceRequest).filter(AdvanceRequest.status == "APPROVED_BY_MANAGER").all()
        res = []
        for a in advances:
            emp = db.query(User).filter(User.id == a.employee_id).first()
            from app.models.bank_profile import UserBankProfile
            bank = db.query(UserBankProfile).filter(UserBankProfile.user_id == a.employee_id).first()
            
            res.append({
                "id": a.id,
                "employee_name": emp.full_name if emp else "Unknown",
                "employee_email": emp.email if emp else "",
                "requested_amount": float(a.requested_amount),
                "approved_amount": float(a.approved_amount) if a.approved_amount is not None else float(a.requested_amount),
                "purpose": a.purpose,
                "quotation_url": a.quotation_url,
                "travel_details": a.travel_details,
                "event_details": a.event_details,
                "status": a.status,
                "created_at": a.created_at,
                "bank_details": {
                    "bank_name": bank.bank_name if bank else "",
                    "account_number": bank.account_number if bank else "",
                    "ifsc_code": bank.ifsc_code if bank else "",
                    "upi_id": bank.upi_id if bank else ""
                } if bank else None
            })
        return res

    elif req_type == "settlements":
        # Settlements that are pending verification
        settlements = db.query(AdvanceSettlement).filter(AdvanceSettlement.status == "PENDING_VERIFICATION").all()
        res = []
        for s in settlements:
            adv = db.query(AdvanceRequest).filter(AdvanceRequest.id == s.advance_id).first()
            emp = db.query(User).filter(User.id == adv.employee_id).first() if adv else None
            from app.models.bank_profile import UserBankProfile
            bank = db.query(UserBankProfile).filter(UserBankProfile.user_id == adv.employee_id).first() if adv else None

            res.append({
                "id": s.id,
                "advance_id": s.advance_id,
                "employee_name": emp.full_name if emp else "Unknown",
                "employee_email": emp.email if emp else "",
                "advance_amount": float(adv.requested_amount) if adv else 0.0,
                "actual_spend": float(s.actual_amount),
                "remaining_amount": float(s.balance_amount),
                "status": s.status,
                "created_at": s.created_at,
                "quotation_url": adv.quotation_url if adv else None,
                "receipt_url": s.receipt_url,
                "purpose": adv.purpose if adv else "",
                "bank_details": {
                    "bank_name": bank.bank_name if bank else "",
                    "account_number": bank.account_number if bank else "",
                    "ifsc_code": bank.ifsc_code if bank else "",
                    "upi_id": bank.upi_id if bank else ""
                } if bank else None
            })
        return res

    else:
        raise HTTPException(status_code=400, detail="Invalid request type")

@router.post("/verification/{req_type}/{id}/action")
def verify_request_action(
    req_type: str,
    id: int,
    req: FinanceRemarkCreate,
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    req_type = req_type.lower()
    action_type = req.action.upper() # APPROVED, REJECTED, CLARIFICATION
    
    if req_type == "reimbursements":
        claim = db.query(ExpenseClaim).filter(ExpenseClaim.id == id).first()
        if not claim:
            raise HTTPException(status_code=404, detail="Reimbursement claim not found")
            
        if action_type == "APPROVED":
            claim.status = "VERIFIED_BY_FINANCE"
        elif action_type == "REJECTED":
            claim.status = "REJECTED_BY_FINANCE"
        elif action_type == "CLARIFICATION":
            claim.status = "AWAITING_CLARIFICATION"
            # Add to Comment threads for Employee visibility
            comment = Comment(
                reference_id=id,
                reference_type="EXPENSE",
                user_id=current_user.id,
                comment_text=f"CLARIFICATION REQUEST: {req.remarks}"
            )
            db.add(comment)
        else:
            raise HTTPException(status_code=400, detail="Invalid action")
            
        # Log to general approvals
        approval = Approval(
            reference_id=id,
            reference_type="EXPENSE",
            approver_id=current_user.id,
            status=action_type,
            remarks=req.remarks
        )
        db.add(approval)
        db.commit()

        # Log finance remark
        finance_service.log_finance_remark(db, current_user.id, id, "EXPENSE", action_type, req.remarks)
        
        # Notify employee
        if action_type == "APPROVED":
            notif_msg = f"Your Reimbursement Claim #{id} has been verified by Finance and forwarded to the Payments Center. Remarks: {req.remarks}"
        else:
            notif_msg = f"Your Reimbursement Claim #{id} has been processed by Finance (Action: {action_type}). Remarks: {req.remarks}"
        notification_service.create_notification(db, claim.employee_id, notif_msg)
        audit_service.log_action(db, current_user.id, f"FINANCE_VERIFY_EXPENSE: Claim {id}, Action: {action_type}, Remarks: {req.remarks}", "FINANCE")
        return {"status": "success", "message": f"Claim status updated to {claim.status}"}

    elif req_type == "advances":
        advance = db.query(AdvanceRequest).filter(AdvanceRequest.id == id).first()
        if not advance:
            raise HTTPException(status_code=404, detail="Advance request not found")
            
        if action_type == "APPROVED":
            # For advances, verification changes status to VERIFIED_BY_FINANCE.
            advance.status = "VERIFIED_BY_FINANCE"
        elif action_type == "REJECTED":
            advance.status = "REJECTED_BY_FINANCE"
        elif action_type == "CLARIFICATION":
            advance.status = "AWAITING_CLARIFICATION"
            comment = Comment(
                reference_id=id,
                reference_type="ADVANCE",
                user_id=current_user.id,
                comment_text=f"CLARIFICATION REQUEST: {req.remarks}"
            )
            db.add(comment)
        else:
            raise HTTPException(status_code=400, detail="Invalid action")
            
        approval = Approval(
            reference_id=id,
            reference_type="ADVANCE",
            approver_id=current_user.id,
            status=action_type,
            remarks=req.remarks
        )
        db.add(approval)
        db.commit()

        finance_service.log_finance_remark(db, current_user.id, id, "ADVANCE", action_type, req.remarks)
        
        # Notify employee
        if action_type == "APPROVED":
            notif_msg = f"Your Cash Advance Request #{id} has been verified by Finance and forwarded to the Payments Center for disbursement. Remarks: {req.remarks}"
        else:
            notif_msg = f"Your Cash Advance Request #{id} has been processed by Finance (Action: {action_type}). Remarks: {req.remarks}"
        notification_service.create_notification(db, advance.employee_id, notif_msg)
        audit_service.log_action(db, current_user.id, f"FINANCE_VERIFY_ADVANCE: Advance {id}, Action: {action_type}, Remarks: {req.remarks}", "FINANCE")
        return {"status": "success", "message": f"Advance request status updated to {advance.status}"}

    elif req_type == "settlements":
        settlement = db.query(AdvanceSettlement).filter(AdvanceSettlement.id == id).first()
        if not settlement:
            raise HTTPException(status_code=404, detail="Settlement not found")
            
        advance = db.query(AdvanceRequest).filter(AdvanceRequest.id == settlement.advance_id).first()
        
        if action_type == "APPROVED":
            settlement.status = "VERIFIED"
            if advance:
                advance.status = "SETTLED"
                
            # If the employee had remaining balance, we recover it
            # Update recovery record if exists
            tracking = db.query(RecoveryTracking).filter(RecoveryTracking.advance_id == settlement.advance_id).first()
            if tracking:
                tracking.outstanding_amount = 0
                tracking.recovery_status = "RECOVERED"
        elif action_type == "REJECTED":
            settlement.status = "REJECTED"
            if advance:
                # Revert to PAID so they can re-settle
                advance.status = "PAID"
        elif action_type == "CLARIFICATION":
            # For settlement, mark advance as AWAITING_CLARIFICATION
            settlement.status = "PENDING_VERIFICATION"
            if advance:
                advance.status = "AWAITING_CLARIFICATION"
            comment = Comment(
                reference_id=id,
                reference_type="SETTLEMENT",
                user_id=current_user.id,
                comment_text=f"CLARIFICATION REQUEST: {req.remarks}"
            )
            db.add(comment)
        else:
            raise HTTPException(status_code=400, detail="Invalid action")
            
        approval = Approval(
            reference_id=id,
            reference_type="SETTLEMENT",
            approver_id=current_user.id,
            status="VERIFIED" if action_type == "APPROVED" else "REJECTED",
            remarks=req.remarks
        )
        db.add(approval)
        db.commit()

        finance_service.log_finance_remark(db, current_user.id, id, "SETTLEMENT", action_type, req.remarks)
        
        if advance:
            notif_msg = f"Your Settlement for Advance Request #{advance.id} was processed by Finance (Action: {action_type}). Remarks: {req.remarks}"
            notification_service.create_notification(db, advance.employee_id, notif_msg)
            
        audit_service.log_action(db, current_user.id, f"FINANCE_VERIFY_SETTLEMENT: Settlement {id}, Action: {action_type}, Remarks: {req.remarks}", "FINANCE")
        return {"status": "success", "message": f"Settlement verification complete: {settlement.status}"}

    else:
        raise HTTPException(status_code=400, detail="Invalid request type")

@router.get("/payments/pending/{req_type}")
def get_pending_payments(
    req_type: str,
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    req_type = req_type.lower()
    if req_type == "reimbursements":
        claims = db.query(ExpenseClaim).filter(ExpenseClaim.status == "VERIFIED_BY_FINANCE").all()
        res = []
        for c in claims:
            emp = db.query(User).filter(User.id == c.employee_id).first()
            from app.models.bank_profile import UserBankProfile
            bank = db.query(UserBankProfile).filter(UserBankProfile.user_id == c.employee_id).first()
            
            res.append({
                "id": c.id,
                "employee": {
                    "full_name": emp.full_name if emp else "Unknown",
                    "email": emp.email if emp else ""
                },
                "total_amount": float(c.total_amount),
                "status": c.status,
                "created_at": c.created_at,
                "bank_details": {
                    "bank_name": bank.bank_name if bank else "",
                    "account_number": bank.account_number if bank else "",
                    "ifsc_code": bank.ifsc_code if bank else "",
                    "upi_id": bank.upi_id if bank else ""
                } if bank else None
            })
        return res
    elif req_type == "advances":
        advances = db.query(AdvanceRequest).filter(AdvanceRequest.status == "VERIFIED_BY_FINANCE").all()
        res = []
        for a in advances:
            emp = db.query(User).filter(User.id == a.employee_id).first()
            from app.models.bank_profile import UserBankProfile
            bank = db.query(UserBankProfile).filter(UserBankProfile.user_id == a.employee_id).first()
            
            res.append({
                "id": a.id,
                "employee": {
                    "full_name": emp.full_name if emp else "Unknown",
                    "email": emp.email if emp else ""
                },
                "requested_amount": float(a.requested_amount),
                "approved_amount": float(a.approved_amount) if a.approved_amount is not None else float(a.requested_amount),
                "purpose": a.purpose,
                "status": a.status,
                "created_at": a.created_at,
                "bank_details": {
                    "bank_name": bank.bank_name if bank else "",
                    "account_number": bank.account_number if bank else "",
                    "ifsc_code": bank.ifsc_code if bank else "",
                    "upi_id": bank.upi_id if bank else ""
                } if bank else None
            })
        return res
    else:
        raise HTTPException(status_code=400, detail="Invalid request type")

@router.post("/payments/bulk", response_model=PaymentBatchResponse)
def process_bulk_payment_route(
    req: PaymentBatchCreate,
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    return finance_service.process_bulk_payment(db, current_user.id, req.batch_name, req.expense_ids)

@router.get("/payments/batches", response_model=List[PaymentBatchResponse])
def get_payment_batches(
    current_user: User = Depends(RoleGuard(["FINANCE", "ADMIN"])),
    db: Session = Depends(get_db)
):
    return db.query(PaymentBatch).order_by(desc(PaymentBatch.created_at)).all()

@router.get("/bill-verification/duplicates")
def get_duplicate_claims_route(
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    return finance_service.check_duplicate_claims(db)

@router.get("/outstanding-advances")
def get_outstanding_advances(
    current_user: User = Depends(RoleGuard(["FINANCE", "ADMIN"])),
    db: Session = Depends(get_db)
):
    finance_service.sync_outstanding_advances(db)
    trackings = db.query(RecoveryTracking).filter(RecoveryTracking.recovery_status != "RECOVERED").all()
    res = []
    for t in trackings:
        emp = db.query(User).filter(User.id == t.employee_id).first()
        adv = db.query(AdvanceRequest).filter(AdvanceRequest.id == t.advance_id).first()
        res.append({
            "id": t.id,
            "employee_id": t.employee_id,
            "employee_name": emp.full_name if emp else "Unknown",
            "employee_email": emp.email if emp else "",
            "advance_id": t.advance_id,
            "purpose": adv.purpose if adv else "",
            "outstanding_amount": float(t.outstanding_amount),
            "recovery_status": t.recovery_status,
            "due_date": t.due_date,
            "created_at": t.created_at
        })
    return res

@router.post("/outstanding-advances/{id}/action")
def take_recovery_action(
    id: int,
    payload: Dict[str, str],
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    action = payload.get("action", "").upper() # REMIND, ESCALATE, RECOVER
    tracking = db.query(RecoveryTracking).filter(RecoveryTracking.id == id).first()
    if not tracking:
        raise HTTPException(status_code=404, detail="Recovery record not found")
        
    adv = db.query(AdvanceRequest).filter(AdvanceRequest.id == tracking.advance_id).first()
    
    if action == "REMIND":
        tracking.recovery_status = "REMINDER_SENT"
        # Notify employee
        notification_service.create_notification(
            db, tracking.employee_id, 
            f"REMINDER: You have an outstanding advance of ₹{tracking.outstanding_amount} for '{adv.purpose if adv else ''}' due on {tracking.due_date.strftime('%Y-%m-%d')}. Please submit settlement."
        )
        audit_service.log_action(db, current_user.id, f"FINANCE_RECOVERY_REMIND: Tracking ID {id}, Employee {tracking.employee_id}", "FINANCE")
    elif action == "ESCALATE":
        tracking.recovery_status = "ESCALATED"
        # Notify employee and their manager
        notification_service.create_notification(
            db, tracking.employee_id,
            f"URGENT ESCALATION: Your outstanding advance of ₹{tracking.outstanding_amount} is overdue and has been escalated to your manager."
        )
        emp = db.query(User).filter(User.id == tracking.employee_id).first()
        if emp and emp.manager_id:
            notification_service.create_notification(
                db, emp.manager_id,
                f"RECOVERY ESCALATION: Employee {emp.full_name} has an overdue outstanding advance of ₹{tracking.outstanding_amount} which is now escalated for recovery."
            )
        audit_service.log_action(db, current_user.id, f"FINANCE_RECOVERY_ESCALATE: Tracking ID {id}, Employee {tracking.employee_id}", "FINANCE")
    elif action == "RECOVER":
        tracking.recovery_status = "RECOVERED"
        tracking.outstanding_amount = 0
        if adv:
            adv.status = "SETTLED"
            
        # Update settlement status if it exists to VERIFIED
        settlement = db.query(AdvanceSettlement).filter(AdvanceSettlement.advance_id == tracking.advance_id).first()
        if settlement:
            settlement.status = "VERIFIED"
            
        notification_service.create_notification(
            db, tracking.employee_id,
            f"CONFIRMATION: Your outstanding advance return of ₹{tracking.outstanding_amount} has been successfully verified and settled."
        )
        audit_service.log_action(db, current_user.id, f"FINANCE_RECOVERY_COMPLETE: Tracking ID {id}, Employee {tracking.employee_id}", "FINANCE")
    else:
        raise HTTPException(status_code=400, detail="Invalid recovery action")
        
    db.commit()
    return {"status": "success", "message": f"Recovery action {action} applied"}

@router.get("/clarifications")
def get_clarifications(
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    # Fetch all claims or advances that are in AWAITING_CLARIFICATION
    claims = db.query(ExpenseClaim).filter(ExpenseClaim.status == "AWAITING_CLARIFICATION").all()
    advs = db.query(AdvanceRequest).filter(AdvanceRequest.status == "AWAITING_CLARIFICATION").all()
    
    res = []
    for c in claims:
        emp = db.query(User).filter(User.id == c.employee_id).first()
        res.append({
            "id": c.id,
            "type": "EXPENSE",
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(c.total_amount),
            "date": c.created_at,
            "status": c.status
        })
    for a in advs:
        emp = db.query(User).filter(User.id == a.employee_id).first()
        res.append({
            "id": a.id,
            "type": "ADVANCE",
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(a.requested_amount),
            "date": a.created_at,
            "status": a.status
        })
    return res

@router.get("/compliance/audit")
def get_compliance_audit(
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    logs = db.query(AuditLog).filter(
        or_(
            AuditLog.module == "FINANCE",
            AuditLog.module == "PAYMENT",
            AuditLog.module == "APPROVAL"
        )
    ).order_by(desc(AuditLog.timestamp)).limit(200).all()
    
    res = []
    for l in logs:
        usr = db.query(User).filter(User.id == l.user_id).first()
        res.append({
            "id": l.id,
            "timestamp": l.timestamp,
            "action": l.action,
            "module": l.module,
            "username": usr.full_name if usr else "System",
            "role": usr.role if usr else "SYSTEM",
            "ip_address": l.ip_address
        })
    return res

@router.get("/approved-expenses")
def get_approved_expenses(
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    claims = db.query(ExpenseClaim).filter(ExpenseClaim.status.in_(["VERIFIED_BY_FINANCE", "PAID"])).all()
    advs = db.query(AdvanceRequest).filter(AdvanceRequest.status.in_(["VERIFIED_BY_FINANCE", "PAID", "SETTLED", "SETTLEMENT_PENDING"])).all()
    
    res = []
    for c in claims:
        emp = db.query(User).filter(User.id == c.employee_id).first()
        purpose_val = c.items[0].description if (c.items and c.items[0].description) else "Reimbursement Claim"
        res.append({
            "id": c.id,
            "type": "EXPENSE",
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(c.total_amount),
            "status": c.status,
            "date": c.created_at,
            "purpose": purpose_val
        })
    for a in advs:
        emp = db.query(User).filter(User.id == a.employee_id).first()
        res.append({
            "id": a.id,
            "type": "ADVANCE",
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(a.approved_amount or a.requested_amount),
            "status": a.status,
            "date": a.created_at,
            "purpose": a.purpose or "Cash Advance Request"
        })
        
    res.sort(key=lambda x: x["date"], reverse=True)
    return res
