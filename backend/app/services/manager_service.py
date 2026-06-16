import datetime
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.models.user import User
from app.models.expense import ExpenseClaim
from app.models.expense_item import ExpenseItem
from app.models.advance import AdvanceRequest
from app.models.pre_approval import PreApproval
from app.models.approval import Approval

def get_team_members(db: Session, manager_id: int):
    return db.query(User).filter(User.role == "EMPLOYEE", User.is_active == True).all()

def get_manager_stats(db: Session, manager_id: int):
    reporting_emps = get_team_members(db, manager_id)
    reporting_emp_ids = [u.id for u in reporting_emps]
    
    if not reporting_emp_ids:
        return {
            "counters": {
                "pending_approvals": 0,
                "approved_requests": 0,
                "rejected_requests": 0,
                "pending_advances": 0,
                "pending_expenses": 0,
                "pending_pre_approvals": 0,
                "team_expense_total": 0.0,
                "team_advance_total": 0.0
            },
            "charts": {
                "category_spending": {},
                "monthly_approvals": []
            },
            "category_stats": {
                "pre_approval": {"pending": 0, "approved": 0, "rejected": 0},
                "expense": {"pending": 0, "approved": 0, "rejected": 0},
                "advance": {"pending": 0, "approved": 0, "rejected": 0}
            },
            "employee_analytics": []
        }

    # Pending counts
    pending_expenses = db.query(ExpenseClaim).filter(
        ExpenseClaim.employee_id.in_(reporting_emp_ids),
        ExpenseClaim.status.in_(["PENDING", "UNDER_REVIEW", "AWAITING_CLARIFICATION"])
    ).count()
    
    pending_advances = db.query(AdvanceRequest).filter(
        AdvanceRequest.employee_id.in_(reporting_emp_ids),
        AdvanceRequest.status.in_(["PENDING", "UNDER_REVIEW", "AWAITING_CLARIFICATION"])
    ).count()
    
    pending_pre_approvals = db.query(PreApproval).filter(
        PreApproval.employee_id.in_(reporting_emp_ids),
        PreApproval.status.in_(["SUBMITTED", "UNDER_REVIEW", "AWAITING_CLARIFICATION"])
    ).count()

    # Pre-Approval counts
    pre_pending = pending_pre_approvals
    pre_approved = db.query(PreApproval).filter(
        PreApproval.employee_id.in_(reporting_emp_ids),
        PreApproval.status == "APPROVED"
    ).count()
    pre_rejected = db.query(PreApproval).filter(
        PreApproval.employee_id.in_(reporting_emp_ids),
        PreApproval.status == "REJECTED"
    ).count()

    # Expense Claim counts
    expense_pending = pending_expenses
    expense_approved = db.query(ExpenseClaim).filter(
        ExpenseClaim.employee_id.in_(reporting_emp_ids),
        ExpenseClaim.status.in_(["APPROVED_BY_MANAGER", "VERIFIED_BY_FINANCE", "PAID"])
    ).count()
    expense_rejected = db.query(ExpenseClaim).filter(
        ExpenseClaim.employee_id.in_(reporting_emp_ids),
        ExpenseClaim.status == "REJECTED_BY_MANAGER"
    ).count()

    # Advance Cash counts
    advance_pending = pending_advances
    advance_approved = db.query(AdvanceRequest).filter(
        AdvanceRequest.employee_id.in_(reporting_emp_ids),
        AdvanceRequest.status.in_(["APPROVED_BY_MANAGER", "PAID", "SETTLEMENT_PENDING", "SETTLED"])
    ).count()
    advance_rejected = db.query(AdvanceRequest).filter(
        AdvanceRequest.employee_id.in_(reporting_emp_ids),
        AdvanceRequest.status == "REJECTED_BY_MANAGER"
    ).count()

    # Approved count by this manager (from Approval table)
    approved_count = db.query(Approval).filter(
        Approval.approver_id == manager_id,
        Approval.status == "APPROVED"
    ).count()

    # Rejected count by this manager (from Approval table)
    rejected_count = db.query(Approval).filter(
        Approval.approver_id == manager_id,
        Approval.status == "REJECTED"
    ).count()

    # Total team approved expenses
    team_expense_total = db.query(func.sum(ExpenseClaim.total_amount)).filter(
        ExpenseClaim.employee_id.in_(reporting_emp_ids),
        ExpenseClaim.status.in_(["APPROVED_BY_MANAGER", "VERIFIED_BY_FINANCE", "PAID"])
    ).scalar() or 0.0

    # Total team approved advances
    team_advance_total = db.query(func.sum(AdvanceRequest.approved_amount)).filter(
        AdvanceRequest.employee_id.in_(reporting_emp_ids),
        AdvanceRequest.status.in_(["APPROVED_BY_MANAGER", "PAID", "SETTLEMENT_PENDING", "SETTLED"])
    ).scalar() or 0.0

    # Category Spending (breakdown for chart)
    category_spending_query = db.query(
        ExpenseItem.category,
        func.sum(ExpenseItem.amount)
    ).join(ExpenseClaim).filter(
        ExpenseClaim.employee_id.in_(reporting_emp_ids),
        ExpenseClaim.status.in_(["APPROVED_BY_MANAGER", "VERIFIED_BY_FINANCE", "PAID"])
    ).group_by(ExpenseItem.category).all()
    category_spending = {cat: float(amt) for cat, amt in category_spending_query}

    # Monthly approvals trend (last 6 months)
    monthly_approvals = []
    for i in range(5, -1, -1):
        today = datetime.date.today()
        year = today.year
        month = today.month - i
        while month <= 0:
            month += 12
            year -= 1
            
        start_date = datetime.datetime(year, month, 1)
        if month == 12:
            end_date = datetime.datetime(year + 1, 1, 1)
        else:
            end_date = datetime.datetime(year, month + 1, 1)
            
        count = db.query(Approval).filter(
            Approval.approver_id == manager_id,
            Approval.created_at >= start_date,
            Approval.created_at < end_date
        ).count()
        
        monthly_approvals.append({
            "month": start_date.strftime("%b %Y"),
            "count": count
        })

    # Employee Analytics aggregation
    employee_analytics = []
    for emp in reporting_emps:
        emp_pre_pending = db.query(PreApproval).filter(PreApproval.employee_id == emp.id, PreApproval.status.in_(["SUBMITTED", "UNDER_REVIEW", "AWAITING_CLARIFICATION"])).count()
        emp_pre_approved = db.query(PreApproval).filter(PreApproval.employee_id == emp.id, PreApproval.status == "APPROVED").count()
        emp_pre_rejected = db.query(PreApproval).filter(PreApproval.employee_id == emp.id, PreApproval.status == "REJECTED").count()

        emp_exp_pending = db.query(ExpenseClaim).filter(ExpenseClaim.employee_id == emp.id, ExpenseClaim.status.in_(["PENDING", "UNDER_REVIEW", "AWAITING_CLARIFICATION"])).count()
        emp_exp_approved = db.query(ExpenseClaim).filter(ExpenseClaim.employee_id == emp.id, ExpenseClaim.status.in_(["APPROVED_BY_MANAGER", "VERIFIED_BY_FINANCE", "PAID"])).count()
        emp_exp_rejected = db.query(ExpenseClaim).filter(ExpenseClaim.employee_id == emp.id, ExpenseClaim.status == "REJECTED_BY_MANAGER").count()

        emp_adv_pending = db.query(AdvanceRequest).filter(AdvanceRequest.employee_id == emp.id, AdvanceRequest.status.in_(["PENDING", "UNDER_REVIEW", "AWAITING_CLARIFICATION"])).count()
        emp_adv_approved = db.query(AdvanceRequest).filter(AdvanceRequest.employee_id == emp.id, AdvanceRequest.status.in_(["APPROVED_BY_MANAGER", "PAID", "SETTLEMENT_PENDING", "SETTLED"])).count()
        emp_adv_rejected = db.query(AdvanceRequest).filter(AdvanceRequest.employee_id == emp.id, AdvanceRequest.status == "REJECTED_BY_MANAGER").count()

        emp_expense_total = db.query(func.sum(ExpenseClaim.total_amount)).filter(
            ExpenseClaim.employee_id == emp.id,
            ExpenseClaim.status.in_(["APPROVED_BY_MANAGER", "VERIFIED_BY_FINANCE", "PAID"])
        ).scalar() or 0.0

        emp_advance_total = db.query(func.sum(AdvanceRequest.approved_amount)).filter(
            AdvanceRequest.employee_id == emp.id,
            AdvanceRequest.status.in_(["APPROVED_BY_MANAGER", "PAID", "SETTLEMENT_PENDING", "SETTLED"])
        ).scalar() or 0.0

        employee_analytics.append({
            "id": emp.id,
            "full_name": emp.full_name,
            "email": emp.email,
            "pre_approval": {
                "pending": emp_pre_pending,
                "approved": emp_pre_approved,
                "rejected": emp_pre_rejected
            },
            "expense": {
                "pending": emp_exp_pending,
                "approved": emp_exp_approved,
                "rejected": emp_exp_rejected
            },
            "advance": {
                "pending": emp_adv_pending,
                "approved": emp_adv_approved,
                "rejected": emp_adv_rejected
            },
            "total_expense_approved": float(emp_expense_total),
            "total_advance_approved": float(emp_advance_total),
            "total_pending": emp_pre_pending + emp_exp_pending + emp_adv_pending,
            "total_approved": emp_pre_approved + emp_exp_approved + emp_adv_approved,
            "total_rejected": emp_pre_rejected + emp_exp_rejected + emp_adv_rejected
        })

    return {
        "counters": {
            "pending_approvals": pending_expenses + pending_advances + pending_pre_approvals,
            "approved_requests": approved_count,
            "rejected_requests": rejected_count,
            "pending_advances": pending_advances,
            "pending_expenses": pending_expenses,
            "pending_pre_approvals": pending_pre_approvals,
            "team_expense_total": float(team_expense_total),
            "team_advance_total": float(team_advance_total)
        },
        "charts": {
            "category_spending": category_spending,
            "monthly_approvals": monthly_approvals
        },
        "category_stats": {
            "pre_approval": {
                "pending": pre_pending,
                "approved": pre_approved,
                "rejected": pre_rejected
            },
            "expense": {
                "pending": expense_pending,
                "approved": expense_approved,
                "rejected": expense_rejected
            },
            "advance": {
                "pending": advance_pending,
                "approved": advance_approved,
                "rejected": advance_rejected
            }
        },
        "employee_analytics": employee_analytics
    }

def get_pending_requests(db: Session, manager_id: int):
    reporting_emps = get_team_members(db, manager_id)
    reporting_emp_ids = [u.id for u in reporting_emps]
    
    if not reporting_emp_ids:
        return {
            "pre_approvals": [],
            "expense_claims": [],
            "advance_requests": []
        }

    # Fetch pre_approvals
    pre_approvals = db.query(PreApproval).filter(
        PreApproval.employee_id.in_(reporting_emp_ids),
        PreApproval.status.in_(["SUBMITTED", "UNDER_REVIEW", "AWAITING_CLARIFICATION"])
    ).order_by(PreApproval.created_at.desc()).all()

    pre_approvals_list = []
    for pre in pre_approvals:
        pre_approvals_list.append({
            "id": pre.id,
            "employee_id": pre.employee_id,
            "employee_name": pre.employee.full_name if pre.employee else "Unknown",
            "title": pre.title,
            "estimated_amount": float(pre.estimated_amount),
            "purpose": pre.purpose,
            "status": pre.status,
            "quotation_url": pre.quotation_url,
            "created_at": pre.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })

    # Fetch expense claims
    expense_claims = db.query(ExpenseClaim).filter(
        ExpenseClaim.employee_id.in_(reporting_emp_ids),
        ExpenseClaim.status.in_(["PENDING", "UNDER_REVIEW", "AWAITING_CLARIFICATION"])
    ).order_by(ExpenseClaim.created_at.desc()).all()

    expense_claims_list = []
    for claim in expense_claims:
        items_list = []
        for item in claim.items:
            items_list.append({
                "id": item.id,
                "category": item.category,
                "amount": float(item.amount),
                "date": item.date.strftime("%Y-%m-%d") if item.date else "",
                "vendor": item.vendor,
                "description": item.description
            })
            
        receipts_list = []
        for rec in claim.receipts:
            receipts_list.append({
                "id": rec.id,
                "file_url": rec.file_url
            })
            
        expense_claims_list.append({
            "id": claim.id,
            "employee_id": claim.employee_id,
            "employee_name": claim.employee.full_name if claim.employee else "Unknown",
            "total_amount": float(claim.total_amount),
            "status": claim.status,
            "created_at": claim.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "items": items_list,
            "receipts": receipts_list
        })

    # Fetch advance requests
    advance_requests = db.query(AdvanceRequest).filter(
        AdvanceRequest.employee_id.in_(reporting_emp_ids),
        AdvanceRequest.status.in_(["PENDING", "UNDER_REVIEW", "AWAITING_CLARIFICATION"])
    ).order_by(AdvanceRequest.created_at.desc()).all()

    advance_requests_list = []
    for adv in advance_requests:
        advance_requests_list.append({
            "id": adv.id,
            "employee_id": adv.employee_id,
            "employee_name": adv.employee.full_name if adv.employee else "Unknown",
            "requested_amount": float(adv.requested_amount),
            "approved_amount": float(adv.approved_amount) if adv.approved_amount is not None else None,
            "status": adv.status,
            "purpose": adv.purpose,
            "created_at": adv.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })

    return {
        "pre_approvals": pre_approvals_list,
        "expense_claims": expense_claims_list,
        "advance_requests": advance_requests_list
    }

def get_team_expenses(db: Session, manager_id: int, employee_id: int = None, category: str = None, status: str = None):
    reporting_emps = get_team_members(db, manager_id)
    reporting_emp_ids = [u.id for u in reporting_emps]
    
    if not reporting_emp_ids:
        return []
        
    query = db.query(ExpenseClaim).filter(ExpenseClaim.employee_id.in_(reporting_emp_ids))
    
    if employee_id:
        query = query.filter(ExpenseClaim.employee_id == employee_id)
    if status:
        query = query.filter(ExpenseClaim.status == status.upper())
        
    claims = query.order_by(ExpenseClaim.created_at.desc()).all()
    results = []
    
    for claim in claims:
        # Filter by category on Python side if filter requested
        if category:
            matching_items = [item for item in claim.items if item.category.upper() == category.upper()]
            if not matching_items:
                continue
        
        items_list = []
        for item in claim.items:
            items_list.append({
                "id": item.id,
                "category": item.category,
                "amount": float(item.amount),
                "date": item.date.strftime("%Y-%m-%d") if item.date else "",
                "vendor": item.vendor,
                "description": item.description
            })
            
        receipts_list = []
        for rec in claim.receipts:
            receipts_list.append({
                "id": rec.id,
                "file_url": rec.file_url
            })
            
        results.append({
            "id": claim.id,
            "employee_id": claim.employee_id,
            "employee_name": claim.employee.full_name if claim.employee else "Unknown",
            "total_amount": float(claim.total_amount),
            "status": claim.status,
            "created_at": claim.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "items": items_list,
            "receipts": receipts_list
        })
        
    return results

def get_approved_expenses(db: Session, manager_id: int):
    # Find all approvals by this manager where reference_type is "EXPENSE" and status is "APPROVED"
    approvals = db.query(Approval).filter(
        Approval.approver_id == manager_id,
        Approval.reference_type == "EXPENSE",
        Approval.status == "APPROVED"
    ).all()
    
    expense_ids = [app.reference_id for app in approvals]
    if not expense_ids:
        return []
        
    claims = db.query(ExpenseClaim).filter(ExpenseClaim.id.in_(expense_ids)).order_by(ExpenseClaim.created_at.desc()).all()
    
    # Format results
    results = []
    for claim in claims:
        # Get approval details (date, remarks)
        app = next((a for a in approvals if a.reference_id == claim.id), None)
        approval_date = app.created_at.strftime("%Y-%m-%d %H:%M:%S") if app else ""
        approval_remarks = app.remarks if app else ""
        
        items_list = []
        for item in claim.items:
            items_list.append({
                "id": item.id,
                "category": item.category,
                "amount": float(item.amount),
                "date": item.date.strftime("%Y-%m-%d") if item.date else "",
                "vendor": item.vendor,
                "description": item.description
            })
            
        results.append({
            "id": claim.id,
            "employee_id": claim.employee_id,
            "employee_name": claim.employee.full_name if claim.employee else "Unknown",
            "total_amount": float(claim.total_amount),
            "status": claim.status,
            "created_at": claim.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            "approved_at": approval_date,
            "remarks": approval_remarks,
            "items": items_list
        })
    return results

def get_team_advances(db: Session, manager_id: int, employee_id: int = None, status: str = None):
    reporting_emps = get_team_members(db, manager_id)
    reporting_emp_ids = [u.id for u in reporting_emps]
    
    if not reporting_emp_ids:
        return []
        
    query = db.query(AdvanceRequest).filter(AdvanceRequest.employee_id.in_(reporting_emp_ids))
    
    if employee_id:
        query = query.filter(AdvanceRequest.employee_id == employee_id)
    if status:
        query = query.filter(AdvanceRequest.status == status.upper())
        
    advances = query.order_by(AdvanceRequest.created_at.desc()).all()
    results = []
    
    for adv in advances:
        results.append({
            "id": adv.id,
            "employee_id": adv.employee_id,
            "employee_name": adv.employee.full_name if adv.employee else "Unknown",
            "requested_amount": float(adv.requested_amount),
            "approved_amount": float(adv.approved_amount) if adv.approved_amount is not None else None,
            "status": adv.status,
            "purpose": adv.purpose,
            "quotation_url": adv.quotation_url,
            "created_at": adv.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })
        
    return results

def get_team_pre_approvals(db: Session, manager_id: int, employee_id: int = None, status: str = None):
    reporting_emps = get_team_members(db, manager_id)
    reporting_emp_ids = [u.id for u in reporting_emps]
    
    if not reporting_emp_ids:
        return []
        
    query = db.query(PreApproval).filter(PreApproval.employee_id.in_(reporting_emp_ids))
    
    if employee_id:
        query = query.filter(PreApproval.employee_id == employee_id)
    if status:
        query = query.filter(PreApproval.status == status.upper())
        
    pre_approvals = query.order_by(PreApproval.created_at.desc()).all()
    results = []
    
    for pre in pre_approvals:
        results.append({
            "id": pre.id,
            "employee_id": pre.employee_id,
            "employee_name": pre.employee.full_name if pre.employee else "Unknown",
            "title": pre.title,
            "estimated_amount": float(pre.estimated_amount),
            "purpose": pre.purpose,
            "status": pre.status,
            "quotation_url": pre.quotation_url,
            "created_at": pre.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })
        
    return results
