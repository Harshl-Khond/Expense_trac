from fastapi import APIRouter, Depends, HTTPException, status, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func, or_, and_, desc
import io
import csv
import datetime
from typing import List, Dict, Any, Optional

from app.core.database import get_db
from app.models.user import User
from app.models.expense import ExpenseClaim
from app.models.expense_item import ExpenseItem
from app.models.receipt import Receipt
from app.models.advance import AdvanceRequest
from app.models.settlement import AdvanceSettlement
from app.models.payment import Payment
from app.models.audit_log import AuditLog
from app.models.approval import Approval
from app.models.recovery_tracking import RecoveryTracking
from app.models.audit_findings import AuditFinding, ComplianceReport
from app.middleware.role_guard import RoleGuard
from app.schemas.auditor import (
    AuditFindingCreate, AuditFindingResponse, 
    ComplianceReportResponse, AuditorDashboardStats
)

router = APIRouter(prefix="/auditor", tags=["Auditor Operations"])

# Security Dependency: ensure only AUDITOR or ADMIN can access auditor API endpoints
auditor_guard = Depends(RoleGuard(["AUDITOR", "ADMIN"]))

@router.get("/dashboard/stats", response_model=AuditorDashboardStats, dependencies=[auditor_guard])
def get_dashboard_stats(db: Session = Depends(get_db)):
    # 1. Total Expense Claims (non-draft)
    total_claims = db.query(ExpenseClaim).filter(ExpenseClaim.is_draft == False).count()

    # 2. Total Reimbursements (PAID or VERIFIED_BY_FINANCE claims)
    total_reimb = db.query(ExpenseClaim).filter(
        ExpenseClaim.is_draft == False,
        ExpenseClaim.status.in_(["PAID", "VERIFIED_BY_FINANCE"])
    ).count()

    # 3. Total Advances Released
    total_adv_released = db.query(func.sum(AdvanceRequest.approved_amount)).filter(
        AdvanceRequest.status.in_(["PAID", "SETTLEMENT_PENDING", "SETTLED"])
    ).scalar() or 0.0

    # 4. Outstanding Advances
    outstanding_adv = db.query(func.sum(RecoveryTracking.outstanding_amount)).filter(
        RecoveryTracking.recovery_status != "RECOVERED"
    ).scalar() or 0.0

    # 5. Overdue Settlements
    overdue_sets = db.query(RecoveryTracking).filter(
        RecoveryTracking.recovery_status != "RECOVERED",
        RecoveryTracking.due_date < datetime.datetime.utcnow()
    ).count()

    # 6. Policy Violations count
    # Count of claims that have meal items > 1000 or single items > 10000
    violations_claims = db.query(ExpenseClaim.id).join(ExpenseItem).filter(
        ExpenseClaim.is_draft == False,
        or_(
            and_(ExpenseItem.category == "MEALS", ExpenseItem.amount > 1000),
            ExpenseItem.amount > 10000
        )
    ).distinct().count()

    # 7. Open Audit Findings
    open_findings = db.query(AuditFinding).count()

    # 8. High Value Transactions (claims > 25000 or advances > 25000)
    hv_claims = db.query(ExpenseClaim).filter(ExpenseClaim.total_amount > 25000, ExpenseClaim.is_draft == False).count()
    hv_advs = db.query(AdvanceRequest).filter(AdvanceRequest.requested_amount > 25000).count()
    hv_txns = hv_claims + hv_advs

    return {
        "total_expense_claims": total_claims,
        "total_reimbursements": total_reimb,
        "total_advances_released": float(total_adv_released),
        "outstanding_advances": float(outstanding_adv),
        "overdue_settlements": overdue_sets,
        "policy_violations": violations_claims,
        "open_audit_findings": open_findings,
        "high_value_transactions": hv_txns
    }

@router.get("/dashboard/charts", dependencies=[auditor_guard])
def get_dashboard_charts(db: Session = Depends(get_db)):
    is_sqlite = db.bind.dialect.name == 'sqlite'
    if is_sqlite:
        expense_date_func = func.strftime('%Y-%m', ExpenseClaim.created_at)
        payment_date_func = func.strftime('%Y-%m', Payment.processed_at)
        tracking_date_func = func.strftime('%Y-%m', RecoveryTracking.created_at)
    else:
        expense_date_func = func.to_char(ExpenseClaim.created_at, 'YYYY-MM')
        payment_date_func = func.to_char(Payment.processed_at, 'YYYY-MM')
        tracking_date_func = func.to_char(RecoveryTracking.created_at, 'YYYY-MM')

    # Chart 1: Expense Trend (Monthly volume of submitted claims)
    monthly_volume = db.query(
        expense_date_func.label('month'),
        func.sum(ExpenseClaim.total_amount).label('total')
    ).filter(ExpenseClaim.is_draft == False).group_by('month').order_by('month').all()
    expense_trend = [{"month": r[0] or "Unknown", "total": float(r[1] or 0)} for r in monthly_volume]

    # Chart 2: Reimbursement Trend (Paid vs Pending)
    reimb_paid = db.query(func.sum(ExpenseClaim.total_amount)).filter(ExpenseClaim.status == "PAID").scalar() or 0.0
    reimb_pending = db.query(func.sum(ExpenseClaim.total_amount)).filter(
        ExpenseClaim.is_draft == False,
        ExpenseClaim.status.in_(["PENDING", "APPROVED_BY_MANAGER", "VERIFIED_BY_FINANCE", "UNDER_REVIEW", "AWAITING_CLARIFICATION"])
    ).scalar() or 0.0
    reimbursement_trend = {
        "paid": float(reimb_paid),
        "pending": float(reimb_pending)
    }

    # Chart 3: Advance Trend (Released vs Settled)
    adv_released = db.query(func.sum(AdvanceRequest.approved_amount)).filter(
        AdvanceRequest.status.in_(["PAID", "SETTLEMENT_PENDING", "SETTLED"])
    ).scalar() or 0.0
    adv_settled = db.query(func.sum(AdvanceRequest.approved_amount)).filter(
        AdvanceRequest.status == "SETTLED"
    ).scalar() or 0.0
    advance_trend = {
        "released": float(adv_released),
        "settled": float(adv_settled)
    }

    # Chart 4: Category Spending
    cat_spending = db.query(
        ExpenseItem.category,
        func.sum(ExpenseItem.amount).label('total')
    ).join(ExpenseClaim).filter(ExpenseClaim.is_draft == False).group_by(ExpenseItem.category).all()
    category_spending = [{"category": r[0], "total": float(r[1] or 0)} for r in cat_spending]

    # Chart 5: Outstanding Advance Trend (Outstanding balance by month of creation)
    outstanding_trend = db.query(
        tracking_date_func.label('month'),
        func.sum(RecoveryTracking.outstanding_amount).label('total')
    ).filter(RecoveryTracking.recovery_status != "RECOVERED").group_by('month').order_by('month').all()
    outstanding_advance_trend = [{"month": r[0] or "Unknown", "total": float(r[1] or 0)} for r in outstanding_trend]

    # Department Spending Trend (dynamic join from User)
    dept_spending = db.query(
        User.role.label('department'), # using role as a proxy for department in the database
        func.sum(ExpenseClaim.total_amount).label('total')
    ).join(ExpenseClaim, User.id == ExpenseClaim.employee_id).filter(ExpenseClaim.is_draft == False).group_by(User.role).all()
    department_spending = [{"department": r[0], "total": float(r[1] or 0)} for r in dept_spending]

    return {
        "expense_trend": expense_trend,
        "reimbursement_trend": reimbursement_trend,
        "advance_trend": advance_trend,
        "category_spending": category_spending,
        "outstanding_advance_trend": outstanding_advance_trend,
        "department_spending": department_spending
    }

@router.get("/audit-review/{category}", dependencies=[auditor_guard])
def get_audit_review(category: str, db: Session = Depends(get_db)):
    category = category.lower()
    
    if category == "expenses":
        claims = db.query(ExpenseClaim).filter(ExpenseClaim.is_draft == False).order_by(desc(ExpenseClaim.created_at)).all()
        res = []
        for c in claims:
            emp = db.query(User).filter(User.id == c.employee_id).first()
            # Category representation
            primary_cat = "Multiple"
            if len(c.items) == 1:
                primary_cat = c.items[0].category
            elif len(c.items) == 0:
                primary_cat = "None"
                
            res.append({
                "id": c.id,
                "claim_number": f"EXP-{c.id:05d}",
                "employee_name": emp.full_name if emp else "Unknown",
                "category": primary_cat,
                "amount": float(c.total_amount),
                "status": c.status,
                "created_at": c.created_at
            })
        return res

    elif category == "reimbursements":
        # PAID or VERIFIED_BY_FINANCE claims
        claims = db.query(ExpenseClaim).filter(
            ExpenseClaim.is_draft == False,
            ExpenseClaim.status.in_(["PAID", "VERIFIED_BY_FINANCE"])
        ).order_by(desc(ExpenseClaim.created_at)).all()
        res = []
        for c in claims:
            emp = db.query(User).filter(User.id == c.employee_id).first()
            
            # Fetch Payment info
            pmt = db.query(Payment).filter(Payment.expense_id == c.id).first()
            payment_date = pmt.processed_at if pmt else c.created_at
            utr = pmt.utr_number if pmt else "N/A"
            pmt_status = pmt.payment_status if pmt else "PROCESSING"
            if c.status == "VERIFIED_BY_FINANCE" and not pmt:
                pmt_status = "PENDING_DISBURSEMENT"
                
            res.append({
                "id": c.id,
                "employee_name": emp.full_name if emp else "Unknown",
                "amount": float(c.total_amount),
                "payment_date": payment_date,
                "utr_number": utr,
                "payment_status": pmt_status
            })
        return res

    elif category == "advances":
        advances = db.query(AdvanceRequest).order_by(desc(AdvanceRequest.created_at)).all()
        res = []
        for a in advances:
            emp = db.query(User).filter(User.id == a.employee_id).first()
            # Settlement status check
            settle = db.query(AdvanceSettlement).filter(AdvanceSettlement.advance_id == a.id).first()
            settle_status = settle.status if settle else "NOT_SUBMITTED"
            if a.status == "SETTLED":
                settle_status = "SETTLED"
            elif a.status == "SETTLEMENT_PENDING":
                settle_status = "PENDING_VERIFICATION"
                
            res.append({
                "id": a.id,
                "advance_request": a.purpose or "Advance Request",
                "employee_name": emp.full_name if emp else "Unknown",
                "requested_amount": float(a.requested_amount),
                "released_amount": float(a.approved_amount or a.requested_amount),
                "release_date": a.created_at,
                "status": a.status,
                "settlement_status": settle_status
            })
        return res

    elif category == "settlements":
        settlements = db.query(AdvanceSettlement).order_by(desc(AdvanceSettlement.created_at)).all()
        res = []
        for s in settlements:
            adv = db.query(AdvanceRequest).filter(AdvanceRequest.id == s.advance_id).first()
            emp = db.query(User).filter(User.id == adv.employee_id).first() if adv else None
            res.append({
                "id": s.id,
                "advance_id": s.advance_id,
                "employee_name": emp.full_name if emp else "Unknown",
                "advance_amount": float(adv.approved_amount or adv.requested_amount) if adv else 0.0,
                "actual_spend": float(s.actual_amount),
                "balance_amount": float(s.balance_amount),
                "settlement_status": s.status
            })
        return res

    else:
        raise HTTPException(status_code=400, detail="Invalid review category")

@router.get("/compliance/alerts", dependencies=[auditor_guard])
def get_compliance_alerts(db: Session = Depends(get_db)):
    # 1. Policy Violations
    # - Meal Limit > 1000
    # - Item > 10000
    violations = []
    violation_items = db.query(ExpenseItem).join(ExpenseClaim).filter(
        ExpenseClaim.is_draft == False,
        or_(
            and_(ExpenseItem.category == "MEALS", ExpenseItem.amount > 1000),
            ExpenseItem.amount > 10000
        )
    ).all()
    for item in violation_items:
        emp = db.query(User).filter(User.id == item.claim.employee_id).first()
        reason = f"Meal Limit ₹1000 Exceeded (Claimed ₹{item.amount:.2f})" if item.category == "MEALS" else f"Single item {item.category} exceeds limit of ₹10,000 (Claimed ₹{item.amount:.2f})"
        violations.append({
            "id": item.id,
            "request_id": item.claim_id,
            "request_type": "EXPENSE",
            "employee_name": emp.full_name if emp else "Unknown",
            "claim_number": f"EXP-{item.claim_id:05d}",
            "amount": float(item.amount),
            "violation_reason": reason
        })

    # 2. Missing Documents
    # - Claims with NO receipt attachments
    missing_docs = []
    claims_no_receipt = db.query(ExpenseClaim).filter(
        ExpenseClaim.is_draft == False,
        ~ExpenseClaim.receipts.any()
    ).all()
    for claim in claims_no_receipt:
        emp = db.query(User).filter(User.id == claim.employee_id).first()
        missing_docs.append({
            "id": claim.id,
            "request_id": claim.id,
            "request_type": "EXPENSE",
            "employee_name": emp.full_name if emp else "Unknown",
            "document_type": "Receipt Attachment",
            "description": f"Expense claim #{claim.id} submitted for ₹{claim.total_amount:.2f} without physical/digital receipt invoice uploads."
        })

    # Settlements missing receipts
    settlements_no_receipt = db.query(AdvanceSettlement).filter(
        or_(AdvanceSettlement.receipt_url == None, AdvanceSettlement.receipt_url == "")
    ).all()
    for settle in settlements_no_receipt:
        adv = db.query(AdvanceRequest).filter(AdvanceRequest.id == settle.advance_id).first()
        emp = db.query(User).filter(User.id == adv.employee_id).first() if adv else None
        missing_docs.append({
            "id": settle.id,
            "request_id": settle.advance_id,
            "request_type": "SETTLEMENT",
            "employee_name": emp.full_name if emp else "Unknown",
            "document_type": "Settlement Invoice",
            "description": f"Advance settlement #{settle.id} for advance #{settle.advance_id} (spent ₹{settle.actual_amount:.2f}) has no invoice upload."
        })

    # 3. Unusual Expenses
    # - Travel > 50,000
    # - Claim total > 50,000
    unusual = []
    high_value_claims = db.query(ExpenseClaim).filter(
        ExpenseClaim.is_draft == False,
        ExpenseClaim.total_amount > 50000
    ).all()
    for c in high_value_claims:
        emp = db.query(User).filter(User.id == c.employee_id).first()
        unusual.append({
            "id": c.id,
            "request_id": c.id,
            "request_type": "EXPENSE",
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(c.total_amount),
            "description": f"Outlier claim value: Total amount ₹{c.total_amount:.2f} is significantly higher than average expense claim.",
            "flag": "Potential Compliance Risk"
        })

    high_value_advs = db.query(AdvanceRequest).filter(
        AdvanceRequest.requested_amount > 50000
    ).all()
    for a in high_value_advs:
        emp = db.query(User).filter(User.id == a.employee_id).first()
        unusual.append({
            "id": a.id,
            "request_id": a.id,
            "request_type": "ADVANCE",
            "employee_name": emp.full_name if emp else "Unknown",
            "amount": float(a.requested_amount),
            "description": f"Outlier cash advance: Requested cash advance ₹{a.requested_amount:.2f} for purpose '{a.purpose}' is a high risk allocation.",
            "flag": "Potential Compliance Risk"
        })

    return {
        "policy_violations": violations,
        "missing_documents": missing_docs,
        "unusual_expenses": unusual
    }

@router.get("/payments", dependencies=[auditor_guard])
def get_payments_audit(db: Session = Depends(get_db)):
    payments = db.query(Payment).order_by(desc(Payment.processed_at)).all()
    res = []
    for p in payments:
        emp_name = "System"
        employee_email = ""
        ref_type = "UNKNOWN"
        ref_id = 0
        purpose = ""
        
        if p.expense_id:
            c = db.query(ExpenseClaim).filter(ExpenseClaim.id == p.expense_id).first()
            if c:
                ref_type = "EXPENSE"
                ref_id = c.id
                emp = db.query(User).filter(User.id == c.employee_id).first()
                if emp:
                    emp_name = emp.full_name
                    employee_email = emp.email
                purpose = c.items[0].description if (c.items and c.items[0].description) else "Reimbursement Claim"
        elif p.advance_id:
            a = db.query(AdvanceRequest).filter(AdvanceRequest.id == p.advance_id).first()
            if a:
                ref_type = "ADVANCE"
                ref_id = a.id
                emp = db.query(User).filter(User.id == a.employee_id).first()
                if emp:
                    emp_name = emp.full_name
                    employee_email = emp.email
                purpose = a.purpose
                
        # Get approval audit remarks
        app = db.query(Approval).filter(
            Approval.reference_id == ref_id,
            Approval.reference_type == ref_type
        ).order_by(desc(Approval.created_at)).first()
        remarks = app.remarks if app else "No remarks log"
        
        res.append({
            "id": p.id,
            "employee_name": emp_name,
            "employee_email": employee_email,
            "amount": float(p.amount),
            "utr_number": p.utr_number or "N/A",
            "transaction_id": p.transaction_id,
            "payment_date": p.processed_at,
            "payment_status": p.payment_status,
            "request_type": ref_type,
            "request_id": ref_id,
            "purpose": purpose,
            "payment_trail": f"Approved -> Finance Verified -> Disbursed via Bank Transfer",
            "payment_remarks": remarks
        })
    return res

@router.get("/logs", dependencies=[auditor_guard])
def get_logs_timeline(
    search: Optional[str] = None,
    module: Optional[str] = None,
    limit: int = 200,
    skip: int = 0,
    db: Session = Depends(get_db)
):
    query = db.query(AuditLog)
    if module:
        query = query.filter(AuditLog.module == module.upper())
    if search:
        query = query.filter(
            or_(
                AuditLog.action.ilike(f"%{search}%"),
                AuditLog.module.ilike(f"%{search}%")
            )
        )
    
    logs = query.order_by(desc(AuditLog.timestamp)).offset(skip).limit(limit).all()
    res = []
    for l in logs:
        usr = db.query(User).filter(User.id == l.user_id).first() if l.user_id else None
        res.append({
            "id": l.id,
            "timestamp": l.timestamp,
            "action": l.action,
            "module": l.module,
            "user_name": usr.full_name if usr else "System/Cron",
            "user_email": usr.email if usr else "",
            "user_role": usr.role if usr else "SYSTEM",
            "ip_address": l.ip_address
        })
    return res

@router.get("/user-activity", dependencies=[auditor_guard])
def get_user_activity(db: Session = Depends(get_db)):
    # Aggregated stats for active users in roles
    
    # 1. Employees Activity (Submissions)
    employees = db.query(User).filter(User.role == "EMPLOYEE").all()
    employee_activity = []
    for emp in employees:
        claims_cnt = db.query(ExpenseClaim).filter(ExpenseClaim.employee_id == emp.id, ExpenseClaim.is_draft == False).count()
        advs_cnt = db.query(AdvanceRequest).filter(AdvanceRequest.employee_id == emp.id).count()
        settles_cnt = db.query(AdvanceSettlement).join(AdvanceRequest).filter(AdvanceRequest.employee_id == emp.id).count()
        
        employee_activity.append({
            "user_id": emp.id,
            "full_name": emp.full_name,
            "email": emp.email,
            "claims_submitted": claims_cnt,
            "advances_requested": advs_cnt,
            "settlements_submitted": settles_cnt,
            "is_active": emp.is_active
        })

    # 2. Managers Activity (Approvals)
    managers = db.query(User).filter(User.role == "MANAGER").all()
    manager_activity = []
    for mgr in managers:
        approvals = db.query(Approval).filter(
            Approval.approver_id == mgr.id,
            Approval.status == "APPROVED"
        ).count()
        rejections = db.query(Approval).filter(
            Approval.approver_id == mgr.id,
            Approval.status == "REJECTED"
        ).count()
        clarifications = db.query(Approval).filter(
            Approval.approver_id == mgr.id,
            Approval.status == "CLARIFICATION"
        ).count()
        
        manager_activity.append({
            "user_id": mgr.id,
            "full_name": mgr.full_name,
            "email": mgr.email,
            "approvals": approvals,
            "rejections": rejections,
            "clarifications": clarifications,
            "is_active": mgr.is_active
        })

    # 3. Finance Activity (Disbursements / Verification)
    finance = db.query(User).filter(User.role == "FINANCE").all()
    finance_activity = []
    for fin in finance:
        verifications = db.query(Approval).filter(
            Approval.approver_id == fin.id,
            Approval.status.in_(["APPROVED", "VERIFIED"])
        ).count()
        payments = db.query(Payment).count() # General payout counts
        
        finance_activity.append({
            "user_id": fin.id,
            "full_name": fin.full_name,
            "email": fin.email,
            "payments_processed": payments,
            "settlements_verified": verifications,
            "is_active": fin.is_active
        })

    # 4. Admin Activity (Overrides/Settings)
    admins = db.query(User).filter(User.role == "ADMIN").all()
    admin_activity = []
    for adm in admins:
        logs_cnt = db.query(AuditLog).filter(AuditLog.user_id == adm.id).count()
        admin_activity.append({
            "user_id": adm.id,
            "full_name": adm.full_name,
            "email": adm.email,
            "configuration_logs": logs_cnt,
            "is_active": adm.is_active
        })

    return {
        "employee_activity": employee_activity,
        "manager_activity": manager_activity,
        "finance_activity": finance_activity,
        "admin_activity": admin_activity
    }

@router.get("/findings", response_model=List[AuditFindingResponse], dependencies=[auditor_guard])
def get_findings(db: Session = Depends(get_db)):
    findings = db.query(AuditFinding).order_by(desc(AuditFinding.created_at)).all()
    res = []
    for f in findings:
        auditor = db.query(User).filter(User.id == f.auditor_id).first()
        res.append({
            "id": f.id,
            "finding_type": f.finding_type,
            "severity": f.severity,
            "description": f.description,
            "request_id": f.request_id,
            "request_type": f.request_type,
            "auditor_id": f.auditor_id,
            "auditor_name": auditor.full_name if auditor else "System Auditor",
            "created_at": f.created_at
        })
    return res

@router.post("/findings", response_model=AuditFindingResponse)
def create_finding(
    req: AuditFindingCreate,
    current_user: User = Depends(RoleGuard(["AUDITOR", "ADMIN"])),
    db: Session = Depends(get_db)
):
    finding = AuditFinding(
        finding_type=req.finding_type.upper(),
        severity=req.severity.upper(),
        description=req.description,
        request_id=req.request_id,
        request_type=req.request_type.upper() if req.request_type else None,
        auditor_id=current_user.id
    )
    db.add(finding)
    db.commit()
    db.refresh(finding)
    
    # Notify employee or relevant roles if finding is high or critical
    if finding.severity in ["HIGH", "CRITICAL"] and finding.request_id and finding.request_type:
        from app.services import notification_service
        # Find employee
        emp_id = None
        if finding.request_type == "EXPENSE":
            claim = db.query(ExpenseClaim).filter(ExpenseClaim.id == finding.request_id).first()
            if claim: emp_id = claim.employee_id
        elif finding.request_type == "ADVANCE":
            adv = db.query(AdvanceRequest).filter(AdvanceRequest.id == finding.request_id).first()
            if adv: emp_id = adv.employee_id
            
        if emp_id:
            notification_service.create_notification(
                db, emp_id,
                f"AUDIT WARNING: A {finding.severity} severity finding was logged for your request #{finding.request_id} ({finding.description})."
            )
            
    return finding

@router.delete("/findings/{id}", status_code=status.HTTP_200_OK)
def delete_finding(
    id: int,
    current_user: User = Depends(RoleGuard(["AUDITOR", "ADMIN"])),
    db: Session = Depends(get_db)
):
    finding = db.query(AuditFinding).filter(AuditFinding.id == id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found")
        
    db.delete(finding)
    db.commit()
    return {"message": "Audit finding deleted successfully"}

@router.get("/reports/compliance", response_model=List[ComplianceReportResponse], dependencies=[auditor_guard])
def get_compliance_reports(db: Session = Depends(get_db)):
    reports = db.query(ComplianceReport).order_by(desc(ComplianceReport.generated_at)).all()
    res = []
    for r in reports:
        generator = db.query(User).filter(User.id == r.generated_by).first()
        res.append({
            "id": r.id,
            "report_name": r.report_name,
            "generated_by": r.generated_by,
            "generated_by_name": generator.full_name if generator else "System",
            "generated_at": r.generated_at
        })
    return res

@router.post("/reports/generate")
def generate_report_csv(
    payload: Dict[str, str],
    current_user: User = Depends(RoleGuard(["AUDITOR", "ADMIN"])),
    db: Session = Depends(get_db)
):
    report_type = payload.get("report_type", "EXPENSE").upper() # EXPENSE, REIMBURSEMENT, ADVANCE, SETTLEMENT, COMPLIANCE, USER_ACTIVITY, PAYMENT
    
    # Save generation event
    report_log = ComplianceReport(
        report_name=f"{report_type.replace('_', ' ').title()} Compliance Report",
        generated_by=current_user.id
    )
    db.add(report_log)
    db.commit()
    db.refresh(report_log)

    output = io.StringIO()
    writer = csv.writer(output)

    if report_type == "EXPENSE":
        writer.writerow(["Claim ID", "Employee Name", "Employee Email", "Amount", "Status", "Date Submitted"])
        claims = db.query(ExpenseClaim).filter(ExpenseClaim.is_draft == False).all()
        for c in claims:
            emp = db.query(User).filter(User.id == c.employee_id).first()
            writer.writerow([
                f"EXP-{c.id:05d}",
                emp.full_name if emp else "Unknown",
                emp.email if emp else "",
                float(c.total_amount),
                c.status,
                c.created_at.strftime("%Y-%m-%d %H:%M:%S")
            ])
            
    elif report_type == "REIMBURSEMENT":
        writer.writerow(["Claim ID", "Employee", "Reimbursement Value", "Payment Date", "UTR Number", "Status"])
        claims = db.query(ExpenseClaim).filter(ExpenseClaim.status.in_(["PAID", "VERIFIED_BY_FINANCE"])).all()
        for c in claims:
            emp = db.query(User).filter(User.id == c.employee_id).first()
            pmt = db.query(Payment).filter(Payment.expense_id == c.id).first()
            writer.writerow([
                c.id,
                emp.full_name if emp else "Unknown",
                float(c.total_amount),
                pmt.processed_at.strftime("%Y-%m-%d %H:%M:%S") if pmt else "N/A",
                pmt.utr_number if pmt else "N/A",
                c.status
            ])
            
    elif report_type == "ADVANCE":
        writer.writerow(["Advance ID", "Purpose", "Employee", "Amount Released", "Date Released", "Status"])
        advs = db.query(AdvanceRequest).all()
        for a in advs:
            emp = db.query(User).filter(User.id == a.employee_id).first()
            writer.writerow([
                a.id,
                a.purpose,
                emp.full_name if emp else "Unknown",
                float(a.approved_amount or a.requested_amount),
                a.created_at.strftime("%Y-%m-%d %H:%M:%S"),
                a.status
            ])
            
    elif report_type == "SETTLEMENT":
        writer.writerow(["Settlement ID", "Advance ID", "Employee", "Advance Value", "Actual Spent", "Returned Balance", "Status"])
        sets = db.query(AdvanceSettlement).all()
        for s in sets:
            adv = db.query(AdvanceRequest).filter(AdvanceRequest.id == s.advance_id).first()
            emp = db.query(User).filter(User.id == adv.employee_id).first() if adv else None
            writer.writerow([
                s.id,
                s.advance_id,
                emp.full_name if emp else "Unknown",
                float(adv.approved_amount or adv.requested_amount) if adv else 0.0,
                float(s.actual_amount),
                float(s.balance_amount),
                s.status
            ])
            
    elif report_type == "COMPLIANCE":
        writer.writerow(["Alert Type", "Transaction ID", "Employee Name", "Amount", "Compliance Note"])
        alerts = get_compliance_alerts(db)
        for pe in alerts["policy_violations"]:
            writer.writerow(["POLICY_VIOLATION", pe["claim_number"], pe["employee_name"], pe["amount"], pe["violation_reason"]])
        for md in alerts["missing_documents"]:
            writer.writerow(["MISSING_DOCUMENT", md["request_id"], md["employee_name"], 0.0, md["description"]])
        for un in alerts["unusual_expenses"]:
            writer.writerow(["UNUSUAL_EXPENSE", un["request_id"], un["employee_name"], un["amount"], un["description"]])
            
    elif report_type == "USER_ACTIVITY":
        writer.writerow(["Role", "Full Name", "Email", "Activity Parameter Summary"])
        acts = get_user_activity(db)
        for emp in acts["employee_activity"]:
            writer.writerow(["EMPLOYEE", emp["full_name"], emp["email"], f"Claims: {emp['claims_submitted']}, Advances: {emp['advances_requested']}, Settlements: {emp['settlements_submitted']}"])
        for mgr in acts["manager_activity"]:
            writer.writerow(["MANAGER", mgr["full_name"], mgr["email"], f"Approvals: {mgr['approvals']}, Rejections: {mgr['rejections']}, Clarifications: {mgr['clarifications']}"])
        for fin in acts["finance_activity"]:
            writer.writerow(["FINANCE", fin["full_name"], fin["email"], f"Disbursed: {fin['payments_processed']}, Verified: {fin['settlements_verified']}"])
        for adm in acts["admin_activity"]:
            writer.writerow(["ADMIN", adm["full_name"], adm["email"], f"Audited actions: {adm['configuration_logs']}"])
            
    elif report_type == "PAYMENT":
        writer.writerow(["Transaction ID", "Employee", "Value Disbursed", "UTR Number", "Date Disbursed", "Status"])
        payments = db.query(Payment).all()
        for p in payments:
            emp_name = "Unknown"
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
            writer.writerow([
                p.transaction_id,
                emp_name,
                float(p.amount),
                p.utr_number or "N/A",
                p.processed_at.strftime("%Y-%m-%d %H:%M:%S"),
                p.payment_status
            ])

    output.seek(0)
    response = StreamingResponse(iter([output.getvalue()]), media_type="text/csv")
    response.headers["Content-Disposition"] = f"attachment; filename=compliance_report_{report_type.lower()}_{int(datetime.datetime.utcnow().timestamp())}.csv"
    return response
