import datetime
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, and_
from fastapi import HTTPException, status
from app.models.finance_remarks import FinanceRemark
from app.models.payment_batches import PaymentBatch
from app.models.recovery_tracking import RecoveryTracking
from app.models.expense import ExpenseClaim
from app.models.expense_item import ExpenseItem
from app.models.receipt import Receipt
from app.models.advance import AdvanceRequest
from app.models.settlement import AdvanceSettlement
from app.models.payment import Payment
from app.models.user import User
from app.models.comment import Comment
from app.models.approval import Approval
from app.services import audit_service, notification_service
from typing import List, Dict, Any, Optional

def sync_outstanding_advances(db: Session):
    """Sync outstanding advances with recovery tracking dynamically."""
    # Find all paid advance requests
    paid_advances = db.query(AdvanceRequest).filter(
        or_(
            AdvanceRequest.status == "PAID",
            AdvanceRequest.status == "SETTLEMENT_PENDING"
        )
    ).all()

    for adv in paid_advances:
        # Check if recovery tracking exists
        tracking = db.query(RecoveryTracking).filter(RecoveryTracking.advance_id == adv.id).first()
        
        # Calculate outstanding amount
        # If there's a settlement, outstanding might be the balance the employee must return
        settlement = db.query(AdvanceSettlement).filter(AdvanceSettlement.advance_id == adv.id).first()
        outstanding = adv.approved_amount if adv.approved_amount is not None else adv.requested_amount
        
        if settlement:
            if settlement.status == "VERIFIED":
                # If verified and balance was returned, outstanding is 0, status is RECOVERED
                outstanding = max(float(settlement.balance_amount), 0.0)
            else:
                outstanding = max(float(settlement.balance_amount), 0.0)
        else:
            outstanding = float(outstanding)

        if not tracking:
            # Create tracking record
            due = adv.created_at + datetime.timedelta(days=30)
            tracking = RecoveryTracking(
                employee_id=adv.employee_id,
                advance_id=adv.id,
                outstanding_amount=outstanding,
                recovery_status="PENDING" if outstanding > 0 else "RECOVERED",
                due_date=due
            )
            db.add(tracking)
        else:
            # Update outstanding amount
            tracking.outstanding_amount = outstanding
            if outstanding <= 0:
                tracking.recovery_status = "RECOVERED"
            
    # Also handle settled advances - mark them RECOVERED
    settled_advances = db.query(AdvanceRequest).filter(AdvanceRequest.status == "SETTLED").all()
    for adv in settled_advances:
        tracking = db.query(RecoveryTracking).filter(RecoveryTracking.advance_id == adv.id).first()
        if tracking:
            tracking.outstanding_amount = 0
            tracking.recovery_status = "RECOVERED"
            
    db.commit()

def check_duplicate_claims(db: Session) -> List[Dict[str, Any]]:
    """Scan all active expense claims for duplicate receipts or duplicate (vendor, amount, date) items."""
    alerts = []
    
    # Query all active (not draft, not rejected) claims
    active_claims = db.query(ExpenseClaim).filter(
        and_(
            ExpenseClaim.is_draft == False,
            ExpenseClaim.status != "REJECTED_BY_MANAGER",
            ExpenseClaim.status != "REJECTED_BY_FINANCE"
        )
    ).all()
    
    active_claim_ids = [c.id for c in active_claims]
    if not active_claim_ids:
        return alerts

    # 1. Receipt URL duplicates
    receipts = db.query(Receipt).filter(Receipt.expense_id.in_(active_claim_ids)).all()
    receipt_map = {}
    for r in receipts:
        if r.file_url:
            receipt_map.setdefault(r.file_url, []).append(r)
            
    for url, r_list in receipt_map.items():
        if len(r_list) > 1:
            # Found duplicate receipt URL!
            for i in range(len(r_list)):
                for j in range(i + 1, len(r_list)):
                    c1 = db.query(ExpenseClaim).filter(ExpenseClaim.id == r_list[i].expense_id).first()
                    c2 = db.query(ExpenseClaim).filter(ExpenseClaim.id == r_list[j].expense_id).first()
                    if c1 and c2 and c1.id != c2.id:
                        emp1 = db.query(User).filter(User.id == c1.employee_id).first()
                        alerts.append({
                            "id": r_list[i].id,
                            "employee_name": emp1.full_name if emp1 else "Unknown",
                            "amount": float(c1.total_amount),
                            "category": "RECEIPT",
                            "created_at": c1.created_at,
                            "reason": f"Duplicate receipt URL shared with Claim #{c2.id}",
                            "receipt_url": url,
                            "matching_claim_id": c2.id
                        })

    # 2. Duplicate Items by Vendor, Amount, Date
    items = db.query(ExpenseItem).filter(ExpenseItem.claim_id.in_(active_claim_ids)).all()
    item_map = {}
    for item in items:
        # Skip items with zero amount or empty vendor
        if not item.vendor or not item.amount:
            continue
        key = (item.vendor.strip().lower(), float(item.amount), item.date)
        item_map.setdefault(key, []).append(item)

    for key, i_list in item_map.items():
        if len(i_list) > 1:
            # Found duplicate claims by vendor, amount, and date!
            for i in range(len(i_list)):
                for j in range(i + 1, len(i_list)):
                    item1 = i_list[i]
                    item2 = i_list[j]
                    if item1.claim_id != item2.claim_id:
                        c1 = db.query(ExpenseClaim).filter(ExpenseClaim.id == item1.claim_id).first()
                        c2 = db.query(ExpenseClaim).filter(ExpenseClaim.id == item2.claim_id).first()
                        if c1 and c2:
                            emp1 = db.query(User).filter(User.id == c1.employee_id).first()
                            alerts.append({
                                "id": item1.id,
                                "employee_name": emp1.full_name if emp1 else "Unknown",
                                "amount": float(item1.amount),
                                "category": item1.category,
                                "created_at": c1.created_at,
                                "reason": f"Matches item in Claim #{c2.id} (Same Vendor, Amount, Date)",
                                "receipt_url": None,
                                "matching_claim_id": c2.id
                            })
                            
    return alerts

def get_finance_dashboard_stats(db: Session) -> Dict[str, Any]:
    # Sync outstanding advances first
    sync_outstanding_advances(db)
    
    # Counts
    pending_reimbursements = db.query(ExpenseClaim).filter(ExpenseClaim.status == "APPROVED_BY_MANAGER").count()
    pending_advance_requests = db.query(AdvanceRequest).filter(AdvanceRequest.status == "APPROVED_BY_MANAGER").count()
    pending_settlements = db.query(AdvanceSettlement).filter(AdvanceSettlement.status == "PENDING_VERIFICATION").count()
    
    # Totals
    total_paid_reimbursements = db.query(func.sum(Payment.amount)).filter(
        Payment.expense_id != None, Payment.payment_status == "PAID"
    ).scalar() or 0.0
    
    total_released_advances = db.query(func.sum(Payment.amount)).filter(
        Payment.advance_id != None, Payment.payment_status == "PAID"
    ).scalar() or 0.0
    
    outstanding_advances = db.query(func.sum(RecoveryTracking.outstanding_amount)).filter(
        RecoveryTracking.recovery_status != "RECOVERED"
    ).scalar() or 0.0
    
    overdue_settlements = db.query(RecoveryTracking).filter(
        and_(
            RecoveryTracking.due_date < datetime.datetime.utcnow(),
            RecoveryTracking.recovery_status != "RECOVERED"
        )
    ).count()

    duplicate_alerts = len(check_duplicate_claims(db))

    # Charts: Monthly Payouts
    is_sqlite = db.bind.dialect.name == 'sqlite'
    if is_sqlite:
        expense_date_func = func.strftime('%Y-%m', ExpenseClaim.created_at)
        payment_date_func = func.strftime('%Y-%m', Payment.processed_at)
    else:
        expense_date_func = func.to_char(ExpenseClaim.created_at, 'YYYY-MM')
        payment_date_func = func.to_char(Payment.processed_at, 'YYYY-MM')

    monthly_expenses_query = db.query(
        expense_date_func.label('month'),
        func.sum(ExpenseClaim.total_amount).label('total')
    ).filter(ExpenseClaim.status == "PAID").group_by('month').all()
    monthly_expenses = [{"month": r[0], "total": float(r[1])} for r in monthly_expenses_query if r[0]]

    monthly_reimb_query = db.query(
        payment_date_func.label('month'),
        func.sum(Payment.amount).label('total')
    ).filter(Payment.expense_id != None, Payment.payment_status == "PAID").group_by('month').all()
    monthly_reimbursements = [{"month": r[0], "total": float(r[1])} for r in monthly_reimb_query if r[0]]

    monthly_adv_query = db.query(
        payment_date_func.label('month'),
        func.sum(Payment.amount).label('total')
    ).filter(Payment.advance_id != None, Payment.payment_status == "PAID").group_by('month').all()
    monthly_advance_releases = [{"month": r[0], "total": float(r[1])} for r in monthly_adv_query if r[0]]

    # Category spending
    category_spending_query = db.query(
        ExpenseItem.category,
        func.sum(ExpenseItem.amount).label('total')
    ).join(ExpenseClaim).filter(ExpenseClaim.status == "PAID").group_by(ExpenseItem.category).all()
    category_spending = [{"category": r[0], "total": float(r[1])} for r in category_spending_query]

    # Settlement completion rate
    total_sets = db.query(AdvanceSettlement).count()
    completed_sets = db.query(AdvanceSettlement).filter(AdvanceSettlement.status == "VERIFIED").count()
    settlement_completion_rate = (completed_sets / total_sets * 100) if total_sets > 0 else 100.0

    # High Value Requests (claims/advances > 25000)
    high_value_requests = []
    hv_claims = db.query(ExpenseClaim).filter(ExpenseClaim.total_amount > 25000, ExpenseClaim.status == "APPROVED_BY_MANAGER").all()
    for c in hv_claims:
        emp = db.query(User).filter(User.id == c.employee_id).first()
        high_value_requests.append({
            "id": c.id,
            "type": "EXPENSE",
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(c.total_amount),
            "date": c.created_at
        })
    hv_advs = db.query(AdvanceRequest).filter(AdvanceRequest.requested_amount > 25000, AdvanceRequest.status == "APPROVED_BY_MANAGER").all()
    for a in hv_advs:
        emp = db.query(User).filter(User.id == a.employee_id).first()
        high_value_requests.append({
            "id": a.id,
            "type": "ADVANCE",
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(a.requested_amount),
            "date": a.created_at
        })

    # Policy Exceptions (claims with warning or exceptions)
    # Since policy warnings aren't stored in schema columns, we flag claims where single items are high value (> 10000)
    policy_exceptions = []
    pe_items = db.query(ExpenseItem).join(ExpenseClaim).filter(
        and_(
            ExpenseItem.amount > 10000,
            ExpenseClaim.status == "APPROVED_BY_MANAGER"
        )
    ).all()
    for pi in pe_items:
        emp = db.query(User).filter(User.id == pi.claim.employee_id).first()
        policy_exceptions.append({
            "id": pi.claim.id,
            "employee_name": emp.full_name if emp else "Unknown",
            "category": pi.category,
            "amount": float(pi.amount),
            "reason": f"Single item {pi.category} exceeds limit threshold of 10k"
        })

    # Pending Clarifications
    pending_clarifications = []
    cl_claims = db.query(ExpenseClaim).filter(ExpenseClaim.status == "AWAITING_CLARIFICATION").all()
    for c in cl_claims:
        emp = db.query(User).filter(User.id == c.employee_id).first()
        pending_clarifications.append({
            "id": c.id,
            "type": "EXPENSE",
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(c.total_amount),
            "status": "AWAITING_CLARIFICATION"
        })
    cl_advs = db.query(AdvanceRequest).filter(AdvanceRequest.status == "AWAITING_CLARIFICATION").all()
    for a in cl_advs:
        emp = db.query(User).filter(User.id == a.employee_id).first()
        pending_clarifications.append({
            "id": a.id,
            "type": "ADVANCE",
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(a.requested_amount),
            "status": "AWAITING_CLARIFICATION"
        })

    # Recent Payments
    recent_payments = []
    payments_list = db.query(Payment).order_by(Payment.processed_at.desc()).limit(5).all()
    for p in payments_list:
        emp_name = "System"
        if p.expense_id:
            c = db.query(ExpenseClaim).filter(ExpenseClaim.id == p.expense_id).first()
            if c:
                emp = db.query(User).filter(User.id == c.employee_id).first()
                if emp: emp_name = emp.full_name
        elif p.advance_id:
            a = db.query(AdvanceRequest).filter(AdvanceRequest.id == p.advance_id).first()
            if a:
                emp = db.query(User).filter(User.id == a.employee_id).first()
                if emp: emp_name = emp.full_name
                
        recent_payments.append({
            "id": p.id,
            "employee_name": emp_name,
            "amount": float(p.amount),
            "date": p.processed_at,
            "utr": p.utr_number,
            "status": p.payment_status
        })

    # Outstanding Advances list
    outstanding_advances_list = []
    rec_list = db.query(RecoveryTracking).filter(RecoveryTracking.recovery_status != "RECOVERED").limit(5).all()
    for r in rec_list:
        emp = db.query(User).filter(User.id == r.employee_id).first()
        outstanding_advances_list.append({
            "id": r.id,
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(r.outstanding_amount),
            "due_date": r.due_date,
            "status": r.recovery_status
        })

    return {
        "pending_reimbursements": pending_reimbursements,
        "pending_advance_requests": pending_advance_requests,
        "pending_settlements": pending_settlements,
        "total_paid_reimbursements": float(total_paid_reimbursements),
        "total_released_advances": float(total_released_advances),
        "outstanding_advances": float(outstanding_advances),
        "overdue_settlements": overdue_settlements,
        "duplicate_claim_alerts": duplicate_alerts,
        "monthly_expenses": monthly_expenses,
        "monthly_reimbursements": monthly_reimbursements,
        "monthly_advance_releases": monthly_advance_releases,
        "settlement_completion_rate": float(settlement_completion_rate),
        "category_spending": category_spending,
        "high_value_requests": high_value_requests,
        "policy_exception_requests": policy_exceptions,
        "pending_clarifications": pending_clarifications,
        "recent_payments": recent_payments,
        "outstanding_advances_list": outstanding_advances_list
    }

def process_bulk_payment(db: Session, payer_id: int, batch_name: str, expense_ids: List[int]) -> PaymentBatch:
    if not expense_ids:
        raise HTTPException(status_code=400, detail="No expense claims specified for batch processing")
        
    claims = db.query(ExpenseClaim).filter(ExpenseClaim.id.in_(expense_ids)).all()
    if len(claims) != len(expense_ids):
        raise HTTPException(status_code=400, detail="Some expense claims were not found")
        
    for c in claims:
        if c.status != "VERIFIED_BY_FINANCE":
            raise HTTPException(
                status_code=400,
                detail=f"Claim #{c.id} cannot be paid in state '{c.status}'. Must be VERIFIED_BY_FINANCE."
            )
            
    # Create PaymentBatch
    total_amount = sum(float(c.total_amount) for c in claims)
    batch = PaymentBatch(
        batch_name=batch_name,
        total_amount=total_amount,
        payment_count=len(claims),
        status="PAID"
    )
    db.add(batch)
    db.commit()
    db.refresh(batch)

    # Process individual payments
    for c in claims:
        txn_id = f"TXN-BATCH-{batch.id}-{c.id}-{int(datetime.datetime.utcnow().timestamp())}"
        utr = f"UTR-B-{batch.id}-{c.id}"
        
        # Check uniqueness of txn_id
        existing = db.query(Payment).filter(Payment.transaction_id == txn_id).first()
        if existing:
            txn_id += "-DUP"
            
        payment = Payment(
            expense_id=c.id,
            amount=c.total_amount,
            status="PAID",
            transaction_id=txn_id,
            utr_number=utr,
            payment_status="PAID"
        )
        # Set batch_id column dynamically
        try:
            payment.batch_id = batch.id
        except Exception:
            pass
            
        db.add(payment)
        c.status = "PAID"
        
        # Log remark
        remark = FinanceRemark(
            request_id=c.id,
            request_type="EXPENSE",
            finance_user_id=payer_id,
            action="DISBURSED",
            remarks=f"Disbursed in Bulk Batch: {batch_name}"
        )
        db.add(remark)
        
        # Notify
        notification_service.create_notification(
            db, c.employee_id, f"Your Expense Claim #{c.id} of amount ₹{c.total_amount} has been paid via batch payout: {batch_name}"
        )
        
    db.commit()
    
    audit_service.log_action(
        db, payer_id, f"BULK_PAYMENT_BATCH_PROCESSED: ID {batch.id}, Name: {batch_name}, Count: {len(claims)}, Total: {total_amount}", "PAYMENT"
    )
    
    return batch

def log_finance_remark(db: Session, user_id: int, request_id: int, request_type: str, action: str, remarks: str) -> FinanceRemark:
    remark = FinanceRemark(
        request_id=request_id,
        request_type=request_type.upper(),
        finance_user_id=user_id,
        action=action.upper(),
        remarks=remarks
    )
    db.add(remark)
    db.commit()
    db.refresh(remark)
    return remark
