import datetime
from sqlalchemy import func
from sqlalchemy.orm import Session
from app.models.user import User
from app.models.expense import ExpenseClaim
from app.models.expense_item import ExpenseItem
from app.models.advance import AdvanceRequest
from app.models.settlement import AdvanceSettlement
from app.models.payment import Payment

def get_employee_dashboard(db: Session, employee_id: int):
    # Total Paid Expenses
    total_expenses = db.query(func.sum(ExpenseClaim.total_amount)).filter(
        ExpenseClaim.employee_id == employee_id,
        ExpenseClaim.status == "PAID"
    ).scalar() or 0.0

    # Pending claims count
    pending_claims = db.query(ExpenseClaim).filter(
        ExpenseClaim.employee_id == employee_id,
        ExpenseClaim.status.in_(["PENDING", "APPROVED_BY_MANAGER"])
    ).count()

    # Approved claims (unpaid/paid) count
    approved_claims = db.query(ExpenseClaim).filter(
        ExpenseClaim.employee_id == employee_id,
        ExpenseClaim.status.in_(["VERIFIED_BY_FINANCE", "PAID"])
    ).count()

    # Active advance requests count
    advance_requests = db.query(AdvanceRequest).filter(
        AdvanceRequest.employee_id == employee_id
    ).count()

    # Category breakdown for chart
    categories_query = db.query(
        ExpenseItem.category,
        func.sum(ExpenseItem.amount)
    ).join(ExpenseClaim).filter(
        ExpenseClaim.employee_id == employee_id,
        ExpenseClaim.status == "PAID"
    ).group_by(ExpenseItem.category).all()
    
    categories = {cat: float(amt) for cat, amt in categories_query}

    # Monthly breakdown for chart (last 6 months)
    monthly = []
    for i in range(5, -1, -1):
        # Calculate month
        today = datetime.date.today()
        # Simple month subtraction helper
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
            
        amt = db.query(func.sum(ExpenseClaim.total_amount)).filter(
            ExpenseClaim.employee_id == employee_id,
            ExpenseClaim.status == "PAID",
            ExpenseClaim.created_at >= start_date,
            ExpenseClaim.created_at < end_date
        ).scalar() or 0.0
        
        monthly.append({
            "month": start_date.strftime("%b %Y"),
            "amount": float(amt)
        })

    return {
        "cards": {
            "total_expenses": float(total_expenses),
            "pending_claims": pending_claims,
            "approved_claims": approved_claims,
            "advance_requests": advance_requests
        },
        "charts": {
            "categories": categories,
            "monthly": monthly
        }
    }

def get_manager_dashboard(db: Session):
    # Manager Dashboard: Pending Approvals, Approved Requests, Rejected Requests
    # A manager approves ExpenseClaim (status='PENDING') and AdvanceRequest (status='PENDING')
    pending_expenses = db.query(ExpenseClaim).filter(ExpenseClaim.status == "PENDING").count()
    pending_advances = db.query(AdvanceRequest).filter(AdvanceRequest.status == "PENDING").count()
    
    approved_expenses = db.query(ExpenseClaim).filter(ExpenseClaim.status != "PENDING").count()
    approved_advances = db.query(AdvanceRequest).filter(AdvanceRequest.status != "PENDING").count()
    
    rejected_expenses = db.query(ExpenseClaim).filter(ExpenseClaim.status.in_(["REJECTED_BY_MANAGER", "REJECTED_BY_FINANCE"])).count()
    rejected_advances = db.query(AdvanceRequest).filter(AdvanceRequest.status == "REJECTED_BY_MANAGER").count()

    return {
        "cards": {
            "pending_approvals": pending_expenses + pending_advances,
            "approved_requests": approved_expenses + approved_advances,
            "rejected_requests": rejected_expenses + rejected_advances
        }
    }

def get_finance_dashboard(db: Session):
    # Finance Dashboard: Pending Payments, Outstanding Advances, Settlements Pending
    # Pending Payments: Claims in VERIFIED_BY_FINANCE or Advance Requests in APPROVED_BY_MANAGER
    pending_payments_claims = db.query(ExpenseClaim).filter(ExpenseClaim.status == "VERIFIED_BY_FINANCE").count()
    pending_payouts_advances = db.query(AdvanceRequest).filter(AdvanceRequest.status == "APPROVED_BY_MANAGER").count()
    
    # Outstanding Advances (paid but not settled)
    outstanding_advances = db.query(AdvanceRequest).filter(AdvanceRequest.status == "PAID").count()
    
    # Settlements Pending verification
    settlements_pending = db.query(AdvanceSettlement).filter(AdvanceSettlement.status == "PENDING_VERIFICATION").count()

    # Total outstanding advance money
    outstanding_amount = db.query(func.sum(AdvanceRequest.approved_amount)).filter(
        AdvanceRequest.status == "PAID"
    ).scalar() or 0.0

    return {
        "cards": {
            "pending_payments": pending_payments_claims + pending_payouts_advances,
            "outstanding_advances": outstanding_advances,
            "settlements_pending": settlements_pending,
            "outstanding_amount": float(outstanding_amount)
        }
    }

def get_admin_dashboard(db: Session):
    # Admin Dashboard: Total Users, Total Expenses, Total Advances, Policy Violations (mocked policy check)
    total_users = db.query(User).count()
    
    total_expenses = db.query(func.sum(ExpenseClaim.total_amount)).filter(
        ExpenseClaim.status == "PAID"
    ).scalar() or 0.0
    
    total_advances = db.query(func.sum(AdvanceRequest.approved_amount)).filter(
        AdvanceRequest.status.in_(["PAID", "SETTLED", "SETTLEMENT_PENDING"])
    ).scalar() or 0.0

    # Policy violations: let's flag single expense items exceeding $1000 as a mock policy check!
    policy_violations = db.query(ExpenseItem).filter(ExpenseItem.amount > 1000.00).count()

    return {
        "cards": {
            "total_users": total_users,
            "total_expenses": float(total_expenses),
            "total_advances": float(total_advances),
            "policy_violations": policy_violations
        }
    }
