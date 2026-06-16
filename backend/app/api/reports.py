from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.user import User
from app.models.expense import ExpenseClaim
from app.middleware.role_guard import get_current_user, RoleGuard
from app.services import report_service
import io
import csv

router = APIRouter(prefix="/reports", tags=["Reports & Analytics"])

@router.get("/dashboard/employee")
def get_employee_dashboard_metrics(
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    return report_service.get_employee_dashboard(db, current_user.id)

@router.get("/dashboard/manager")
def get_manager_dashboard_metrics(
    current_user: User = Depends(RoleGuard(["MANAGER"])),
    db: Session = Depends(get_db)
):
    return report_service.get_manager_dashboard(db)

@router.get("/dashboard/finance")
def get_finance_dashboard_metrics(
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    return report_service.get_finance_dashboard(db)

@router.get("/dashboard/admin")
def get_admin_dashboard_metrics(
    current_user: User = Depends(RoleGuard(["ADMIN"])),
    db: Session = Depends(get_db)
):
    return report_service.get_admin_dashboard(db)

@router.get("/export/expenses")
def export_expenses_csv(
    current_user: User = Depends(RoleGuard(["FINANCE", "ADMIN", "AUDITOR"])),
    db: Session = Depends(get_db)
):
    # Fetch all expense claims
    claims = db.query(ExpenseClaim).order_by(ExpenseClaim.created_at.desc()).all()

    # Generate CSV in memory
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow([
        "Claim ID", "Employee ID", "Employee Name", "Total Amount", 
        "Status", "Submission Date"
    ])
    
    # Write rows
    for claim in claims:
        # Resolve employee name dynamically
        emp = db.query(User).filter(User.id == claim.employee_id).first()
        emp_name = emp.full_name if emp else "Unknown User"
        writer.writerow([
            claim.id, claim.employee_id, emp_name, claim.total_amount, 
            claim.status, claim.created_at.strftime("%Y-%m-%d %H:%M:%S")
        ])
        
    output.seek(0)
    
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=expense_claims_report.csv"}
    )
