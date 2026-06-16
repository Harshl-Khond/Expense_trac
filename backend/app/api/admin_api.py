import datetime
import csv
from io import StringIO
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, func
from typing import List, Optional, Dict, Any

from app.core.database import get_db
from app.models.user import User
from app.models.expense import ExpenseClaim
from app.models.advance import AdvanceRequest
from app.models.settlement import AdvanceSettlement
from app.models.payment import Payment
from app.models.ticket import SupportTicket
from app.models.comment import Comment
from app.models.audit_log import AuditLog
from app.models.admin_models import (
    Role, Permission, ExpenseCategory, ApprovalWorkflow,
    NotificationTemplate, MasterData, SystemSetting, role_permissions
)
from app.middleware.role_guard import RoleGuard, get_current_user
from app.core.security import get_password_hash
from app.services import audit_service

# Schema imports
from app.schemas.admin import (
    RoleResponse, PermissionResponse, RolePermissionUpdate,
    ExpenseCategoryCreate, ExpenseCategoryUpdate, ExpenseCategoryResponse,
    ApprovalWorkflowCreate, ApprovalWorkflowUpdate, ApprovalWorkflowResponse,
    NotificationTemplateCreate, NotificationTemplateUpdate, NotificationTemplateResponse,
    MasterDataCreate, MasterDataUpdate, MasterDataResponse,
    SystemSettingResponse, SystemSettingUpdate,
    UserResponseAdmin, UserCreateAdmin, UserUpdateAdmin
)

router = APIRouter(prefix="/admin", tags=["System Administration"])
admin_guard = Depends(RoleGuard(["ADMIN"]))

# --------------------------------------------------------------------------
# ADMIN DASHBOARD TELEMETRY
# --------------------------------------------------------------------------
@router.get("/dashboard/stats", dependencies=[admin_guard])
def get_admin_dashboard_stats(db: Session = Depends(get_db)):
    try:
        # KPI counts
        total_users = db.query(User).count()
        active_users = db.query(User).filter(User.status == "ACTIVE").count()
        pending_users = db.query(User).filter(User.status == "PENDING").count()
        locked_users = db.query(User).filter(or_(User.status == "LOCKED", User.is_locked == True)).count()
        
        employees = db.query(User).filter(User.role == "EMPLOYEE").count()
        managers = db.query(User).filter(User.role == "MANAGER").count()
        finance = db.query(User).filter(User.role == "FINANCE").count()
        auditors = db.query(User).filter(User.role == "AUDITOR").count()
        
        total_claims = db.query(ExpenseClaim).count()
        total_reimbursements = db.query(func.sum(ExpenseClaim.total_amount)).filter(ExpenseClaim.status == "PAID").scalar() or 0.0
        total_advances = db.query(func.sum(AdvanceRequest.requested_amount)).scalar() or 0.0
        total_payments = db.query(func.sum(Payment.amount)).filter(Payment.payment_status == "PAID").scalar() or 0.0

        # Recent activities
        recent_registrations = db.query(User).order_by(User.created_at.desc()).limit(5).all()
        pending_approvals = db.query(User).filter(User.status == "PENDING").order_by(User.created_at.desc()).limit(5).all()
        locked_accounts = db.query(User).filter(or_(User.status == "LOCKED", User.is_locked == True)).limit(5).all()
        recent_admin_activities = db.query(AuditLog).filter(AuditLog.module == "ADMIN").order_by(AuditLog.timestamp.desc()).limit(5).all()

        # Build Chart data in Python (engine-neutral)
        # 1. User growth trend (last 6 months)
        all_users = db.query(User.created_at).all()
        user_trend_dict = {}
        for u in all_users:
            month = u.created_at.strftime("%Y-%m")
            user_trend_dict[month] = user_trend_dict.get(month, 0) + 1
        sorted_user_trend = [{"month": k, "count": v} for k, v in sorted(user_trend_dict.items())][-6:]

        # 2. Monthly requests (Claims, Advances, Settlements count)
        claims = db.query(ExpenseClaim.created_at).all()
        advances = db.query(AdvanceRequest.created_at).all()
        settlements = db.query(AdvanceSettlement.created_at).all()
        
        claims_dict, advances_dict, settlements_dict = {}, {}, {}
        for c in claims:
            month = c.created_at.strftime("%Y-%m")
            claims_dict[month] = claims_dict.get(month, 0) + 1
        for a in advances:
            month = a.created_at.strftime("%Y-%m")
            advances_dict[month] = advances_dict.get(month, 0) + 1
        for s in settlements:
            month = s.created_at.strftime("%Y-%m")
            settlements_dict[month] = settlements_dict.get(month, 0) + 1
            
        all_months = sorted(list(set(list(claims_dict.keys()) + list(advances_dict.keys()) + list(settlements_dict.keys()))))[-6:]
        monthly_requests_trend = []
        for m in all_months:
            monthly_requests_trend.append({
                "month": m,
                "claims": claims_dict.get(m, 0),
                "advances": advances_dict.get(m, 0),
                "settlements": settlements_dict.get(m, 0)
            })

        # 3. Daily Active Users trend (DAU logins last 7 days)
        logins = db.query(AuditLog.timestamp).filter(
            AuditLog.action.in_(["OTP_LOGIN_SUCCESS", "OTP_LOGIN_REQUESTED", "USER_REGISTRATION_VERIFIED"])
        ).all()
        dau_dict = {}
        for l in logins:
            day = l.timestamp.strftime("%Y-%m-%d")
            dau_dict[day] = dau_dict.get(day, 0) + 1
        sorted_dau = [{"date": k, "active_users": v} for k, v in sorted(dau_dict.items())][-7:]

        return {
            "total_users": total_users,
            "active_users": active_users,
            "pending_users": pending_users,
            "locked_users": locked_users,
            "employees": employees,
            "managers": managers,
            "finance": finance,
            "auditors": auditors,
            "total_claims": total_claims,
            "total_reimbursements": float(total_reimbursements),
            "total_advances": float(total_advances),
            "total_payments": float(total_payments),
            "charts": {
                "user_growth": sorted_user_trend,
                "monthly_requests": monthly_requests_trend,
                "daily_active_users": sorted_dau,
                "role_distribution": [
                    {"role": "EMPLOYEE", "count": employees},
                    {"role": "MANAGER", "count": managers},
                    {"role": "FINANCE", "count": finance},
                    {"role": "AUDITOR", "count": auditors}
                ]
            },
            "recent_registrations": [
                {"full_name": u.full_name, "email": u.email, "created_at": u.created_at, "status": u.status} for u in recent_registrations
            ],
            "pending_approvals": [
                {"id": u.id, "full_name": u.full_name, "email": u.email, "created_at": u.created_at} for u in pending_approvals
            ],
            "locked_accounts": [
                {"id": u.id, "full_name": u.full_name, "email": u.email, "failed_attempts": u.failed_login_attempts, "locked_until": u.locked_until} for u in locked_accounts
            ],
            "recent_admin_activities": [
                {"id": a.id, "timestamp": a.timestamp, "action": a.action, "user_name": a.user.full_name if a.user else "System"} for a in recent_admin_activities
            ]
        }
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to load telemetry stats: {str(e)}")

# --------------------------------------------------------------------------
# USER MANAGEMENT (CRUD & APPROVAL QUEUE)
# --------------------------------------------------------------------------
@router.get("/users", response_model=List[UserResponseAdmin], dependencies=[admin_guard])
def list_admin_users(
    search: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    query = db.query(User)
    if search:
        query = query.filter(or_(User.full_name.ilike(f"%{search}%"), User.email.ilike(f"%{search}%")))
    if role and role != "ALL":
        query = query.filter(User.role == role.upper())
    if status and status != "ALL":
        query = query.filter(User.status == status.upper())
    return query.order_by(User.id.asc()).all()

@router.post("/users", response_model=UserResponseAdmin, dependencies=[admin_guard])
def create_admin_user(
    req: UserCreateAdmin,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Verify unique email
    exists = db.query(User).filter(User.email == req.email).first()
    if exists:
        raise HTTPException(status_code=400, detail="Email already registered")
        
    hashed_pwd = get_password_hash(req.password)
    user = User(
        full_name=req.full_name,
        email=req.email,
        password_hash=hashed_pwd,
        role=req.role.upper(),
        is_active=req.is_active,
        is_verified=req.is_verified,
        status="ACTIVE" if req.is_active else "PENDING",
        manager_id=req.manager_id,
        created_by=current_user.id
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    
    # Generate and send Account Activation link via email
    from app.services import otp_service
    otp_service.generate_otp(db, user.email, "ACCOUNT_ACTIVATION")
    
    audit_service.log_action(db, current_user.id, f"USER_CREATED: User {user.email} (Role: {user.role}) created by admin.", "ADMIN")
    return user

@router.put("/users/{user_id}", response_model=UserResponseAdmin, dependencies=[admin_guard])
def update_admin_user(
    user_id: int,
    req: UserUpdateAdmin,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    updates = req.dict(exclude_unset=True)
    if "full_name" in updates: user.full_name = updates["full_name"]
    if "email" in updates:
        # Check email uniqueness
        exists = db.query(User).filter(User.email == updates["email"], User.id != user_id).first()
        if exists:
            raise HTTPException(status_code=400, detail="Email already taken")
        user.email = updates["email"]
    if "role" in updates: user.role = updates["role"].upper()
    if "is_active" in updates: 
        user.is_active = updates["is_active"]
        user.status = "ACTIVE" if updates["is_active"] else "PENDING"
    if "is_verified" in updates: user.is_verified = updates["is_verified"]
    if "is_locked" in updates:
        user.is_locked = updates["is_locked"]
        if not updates["is_locked"]:
            user.failed_login_attempts = 0
            user.status = "ACTIVE"
        else:
            user.status = "LOCKED"
    if "manager_id" in updates: user.manager_id = updates["manager_id"]
    if "password" in updates and updates["password"]:
        user.password_hash = get_password_hash(updates["password"])
        
    db.commit()
    db.refresh(user)
    
    audit_service.log_action(db, current_user.id, f"USER_UPDATED: Details for user {user.email} modified by admin.", "ADMIN")
    return user

@router.put("/users/{user_id}/status", dependencies=[admin_guard])
def toggle_user_status(
    user_id: int,
    is_active: bool,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.is_active = is_active
    user.status = "ACTIVE" if is_active else "REJECTED"
    db.commit()
    
    status_str = "ACTIVATED" if is_active else "DEACTIVATED"
    audit_service.log_action(db, current_user.id, f"USER_STATUS_SET: {user.email} status toggled to {status_str}.", "ADMIN")
    return {"message": f"User status set to {status_str}"}

@router.put("/users/{user_id}/lock", dependencies=[admin_guard])
def lock_unlock_user(
    user_id: int,
    lock: bool,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.is_locked = lock
    if not lock:
        user.failed_login_attempts = 0
        user.status = "ACTIVE"
    else:
        user.status = "LOCKED"
    db.commit()
    
    action_str = "LOCKED" if lock else "UNLOCKED"
    audit_service.log_action(db, current_user.id, f"USER_LOCK_TOGGLED: User {user.email} set to {action_str} by admin.", "ADMIN")
    return {"message": f"User account has been {action_str.lower()}"}

@router.post("/users/{user_id}/reset-password", dependencies=[admin_guard])
def reset_user_password(
    user_id: int,
    new_password: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.password_hash = get_password_hash(new_password)
    user.failed_login_attempts = 0
    db.commit()
    
    audit_service.log_action(db, current_user.id, f"PASSWORD_FORCE_RESET: Password for user {user.email} reset by admin.", "ADMIN")
    return {"message": "User password reset successful"}

@router.get("/users/pending", response_model=List[UserResponseAdmin], dependencies=[admin_guard])
def get_pending_user_registrations(db: Session = Depends(get_db)):
    return db.query(User).filter(User.status == "PENDING").order_by(User.created_at.desc()).all()

@router.post("/users/{user_id}/approve", dependencies=[admin_guard])
def approve_pending_user(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.status = "ACTIVE"
    user.is_active = True
    user.is_verified = True
    user.approved_by = current_user.id
    user.approved_at = datetime.datetime.utcnow()
    db.commit()
    
    audit_service.log_action(db, current_user.id, f"USER_APPROVAL_SUCCESS: Submitter {user.email} approved by admin.", "ADMIN")
    return {"message": f"User {user.email} approved successfully"}

@router.post("/users/{user_id}/reject", dependencies=[admin_guard])
def reject_pending_user(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    user.status = "REJECTED"
    user.is_active = False
    user.approved_by = current_user.id
    user.approved_at = datetime.datetime.utcnow()
    db.commit()
    
    audit_service.log_action(db, current_user.id, f"USER_APPROVAL_REJECTED: Submitter {user.email} rejected by admin.", "ADMIN")
    return {"message": f"User {user.email} rejected successfully"}

# --------------------------------------------------------------------------
# ROLE & PERMISSION MANAGEMENT
# --------------------------------------------------------------------------
@router.get("/roles", response_model=List[RoleResponse], dependencies=[admin_guard])
def get_all_system_roles(db: Session = Depends(get_db)):
    return db.query(Role).all()

@router.get("/permissions", response_model=List[PermissionResponse], dependencies=[admin_guard])
def get_all_system_permissions(db: Session = Depends(get_db)):
    return db.query(Permission).all()

@router.put("/roles/{role_id}/permissions", response_model=RoleResponse, dependencies=[admin_guard])
def update_role_permissions(
    role_id: int,
    req: RolePermissionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    role = db.query(Role).filter(Role.id == role_id).first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")
        
    permissions = db.query(Permission).filter(Permission.id.in_(req.permission_ids)).all()
    role.permissions = permissions
    db.commit()
    db.refresh(role)
    
    audit_service.log_action(db, current_user.id, f"ROLE_PERMISSIONS_MODIFIED: Updated permissions mapping for role {role.name}.", "ADMIN")
    return role

@router.post("/roles/clone", response_model=RoleResponse, dependencies=[admin_guard])
def clone_system_role(
    source_role_name: str,
    target_role_name: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    source = db.query(Role).filter(Role.name == source_role_name.upper()).first()
    if not source:
        raise HTTPException(status_code=404, detail="Source role not found")
        
    exists = db.query(Role).filter(Role.name == target_role_name.upper()).first()
    if exists:
        raise HTTPException(status_code=400, detail="Target role already exists")
        
    new_role = Role(name=target_role_name.upper(), description=f"Cloned from {source_role_name}")
    db.add(new_role)
    db.commit()
    db.refresh(new_role)
    
    new_role.permissions = source.permissions
    db.commit()
    db.refresh(new_role)
    
    audit_service.log_action(db, current_user.id, f"ROLE_CLONED: Cloned role {source_role_name} to {target_role_name}.", "ADMIN")
    return new_role

# --------------------------------------------------------------------------
# WORKFLOW MANAGEMENT
# --------------------------------------------------------------------------
@router.get("/workflows", response_model=List[ApprovalWorkflowResponse], dependencies=[admin_guard])
def get_approval_workflows(db: Session = Depends(get_db)):
    return db.query(ApprovalWorkflow).all()

@router.put("/workflows/{id}", response_model=ApprovalWorkflowResponse, dependencies=[admin_guard])
def update_approval_workflow(
    id: int,
    req: ApprovalWorkflowUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    wf = db.query(ApprovalWorkflow).filter(ApprovalWorkflow.id == id).first()
    if not wf:
        raise HTTPException(status_code=404, detail="Workflow config not found")
        
    updates = req.dict(exclude_unset=True)
    if "name" in updates: wf.name = updates["name"]
    if "sequence" in updates: wf.sequence = updates["sequence"]
    if "escalation_days" in updates: wf.escalation_days = updates["escalation_days"]
    if "is_active" in updates: wf.is_active = updates["is_active"]
    
    db.commit()
    db.refresh(wf)
    
    audit_service.log_action(db, current_user.id, f"WORKFLOW_MODIFIED: Sequence mapping for workflow {wf.name} updated.", "ADMIN")
    return wf

# --------------------------------------------------------------------------
# EXPENSE CATEGORIES
# --------------------------------------------------------------------------
@router.get("/categories", response_model=List[ExpenseCategoryResponse], dependencies=[admin_guard])
def list_expense_categories(db: Session = Depends(get_db)):
    return db.query(ExpenseCategory).all()

@router.post("/categories", response_model=ExpenseCategoryResponse, dependencies=[admin_guard])
def create_expense_category(
    req: ExpenseCategoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    exists = db.query(ExpenseCategory).filter(ExpenseCategory.name == req.name.upper()).first()
    if exists:
        raise HTTPException(status_code=400, detail="Category name already exists")
        
    cat = ExpenseCategory(name=req.name.upper(), display_name=req.display_name, is_enabled=req.is_enabled)
    db.add(cat)
    db.commit()
    db.refresh(cat)
    
    audit_service.log_action(db, current_user.id, f"CATEGORY_CREATED: New expense category {cat.name} added.", "ADMIN")
    return cat

@router.put("/categories/{id}", response_model=ExpenseCategoryResponse, dependencies=[admin_guard])
def update_expense_category(
    id: int,
    req: ExpenseCategoryUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    cat = db.query(ExpenseCategory).filter(ExpenseCategory.id == id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
        
    updates = req.dict(exclude_unset=True)
    if "name" in updates: cat.name = updates["name"].upper()
    if "display_name" in updates: cat.display_name = updates["display_name"]
    if "is_enabled" in updates: cat.is_enabled = updates["is_enabled"]
    
    db.commit()
    db.refresh(cat)
    
    audit_service.log_action(db, current_user.id, f"CATEGORY_UPDATED: Expense category {cat.name} modified by admin.", "ADMIN")
    return cat

# --------------------------------------------------------------------------
# MASTER DATA DROPDOWNS
# --------------------------------------------------------------------------
@router.get("/master-data", response_model=List[MasterDataResponse], dependencies=[admin_guard])
def list_master_data(category: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(MasterData)
    if category:
        query = query.filter(MasterData.category == category.upper())
    return query.all()

@router.post("/master-data", response_model=MasterDataResponse, dependencies=[admin_guard])
def create_master_data(
    req: MasterDataCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    exists = db.query(MasterData).filter(
        MasterData.category == req.category.upper(),
        MasterData.value == req.value
    ).first()
    if exists:
        raise HTTPException(status_code=400, detail="Master value already exists in this category")
        
    md = MasterData(category=req.category.upper(), value=req.value, is_active=req.is_active)
    db.add(md)
    db.commit()
    db.refresh(md)
    
    audit_service.log_action(db, current_user.id, f"MASTER_DATA_CREATED: Added {md.value} to category {md.category}.", "ADMIN")
    return md

@router.put("/master-data/{id}", response_model=MasterDataResponse, dependencies=[admin_guard])
def update_master_data(
    id: int,
    req: MasterDataUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    md = db.query(MasterData).filter(MasterData.id == id).first()
    if not md:
        raise HTTPException(status_code=404, detail="Master data not found")
        
    updates = req.dict(exclude_unset=True)
    if "category" in updates: md.category = updates["category"].upper()
    if "value" in updates: md.value = updates["value"]
    if "is_active" in updates: md.is_active = updates["is_active"]
    
    db.commit()
    db.refresh(md)
    
    audit_service.log_action(db, current_user.id, f"MASTER_DATA_UPDATED: Modified master data entry ID {md.id}.", "ADMIN")
    return md

@router.delete("/master-data/{id}", dependencies=[admin_guard])
def delete_master_data(
    id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    md = db.query(MasterData).filter(MasterData.id == id).first()
    if not md:
        raise HTTPException(status_code=404, detail="Master data not found")
    
    db.delete(md)
    db.commit()
    
    audit_service.log_action(db, current_user.id, f"MASTER_DATA_DELETED: Deleted master data entry ID {id}.", "ADMIN")
    return {"message": "Master data entry deleted"}

# --------------------------------------------------------------------------
# NOTIFICATION TEMPLATES
# --------------------------------------------------------------------------
@router.get("/notifications/templates", response_model=List[NotificationTemplateResponse], dependencies=[admin_guard])
def get_notification_templates(db: Session = Depends(get_db)):
    return db.query(NotificationTemplate).all()

@router.post("/notifications/templates", response_model=NotificationTemplateResponse, dependencies=[admin_guard])
def create_notification_template(
    req: NotificationTemplateCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    exists = db.query(NotificationTemplate).filter(NotificationTemplate.name == req.name.upper()).first()
    if exists:
        raise HTTPException(status_code=400, detail="Template name already exists")
        
    temp = NotificationTemplate(
        name=req.name.upper(),
        subject=req.subject,
        body_template=req.body_template,
        is_enabled=req.is_enabled
    )
    db.add(temp)
    db.commit()
    db.refresh(temp)
    
    audit_service.log_action(db, current_user.id, f"NOTIFICATION_TEMPLATE_CREATED: Created template {temp.name}.", "ADMIN")
    return temp

@router.put("/notifications/templates/{id}", response_model=NotificationTemplateResponse, dependencies=[admin_guard])
def update_notification_template(
    id: int,
    req: NotificationTemplateUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    temp = db.query(NotificationTemplate).filter(NotificationTemplate.id == id).first()
    if not temp:
        raise HTTPException(status_code=404, detail="Notification template not found")
        
    updates = req.dict(exclude_unset=True)
    if "name" in updates: temp.name = updates["name"].upper()
    if "subject" in updates: temp.subject = updates["subject"]
    if "body_template" in updates: temp.body_template = updates["body_template"]
    if "is_enabled" in updates: temp.is_enabled = updates["is_enabled"]
    
    db.commit()
    db.refresh(temp)
    
    audit_service.log_action(db, current_user.id, f"NOTIFICATION_TEMPLATE_UPDATED: Template {temp.name} modified by admin.", "ADMIN")
    return temp

# --------------------------------------------------------------------------
# TIMELINE AUDIT LOG MONITORING
# --------------------------------------------------------------------------
@router.get("/logs", dependencies=[admin_guard])
def list_system_audit_logs(
    search: Optional[str] = None,
    module: Optional[str] = None,
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db)
):
    query = db.query(AuditLog)
    if search:
        query = query.filter(or_(AuditLog.action.ilike(f"%{search}%"), AuditLog.ip_address.ilike(f"%{search}%")))
    if module and module != "ALL":
        query = query.filter(AuditLog.module == module.upper())
        
    logs = query.order_by(AuditLog.timestamp.desc()).offset(skip).limit(limit).all()
    
    return [
        {
            "id": l.id,
            "timestamp": l.timestamp,
            "user_name": l.user.full_name if l.user else "System",
            "user_email": l.user.email if l.user else "",
            "user_role": l.user.role if l.user else "SYSTEM",
            "module": l.module,
            "action": l.action,
            "ip_address": l.ip_address
        } for l in logs
    ]

# --------------------------------------------------------------------------
# SECURITY & SESSION CONTROL
# --------------------------------------------------------------------------
@router.get("/security/dashboard", dependencies=[admin_guard])
def get_security_dashboard(db: Session = Depends(get_db)):
    locked_accounts_count = db.query(User).filter(or_(User.status == "LOCKED", User.is_locked == True)).count()
    failed_attempts_total = db.query(func.sum(User.failed_login_attempts)).scalar() or 0
    suspicious_activities = db.query(AuditLog).filter(
        AuditLog.action.in_(["USER_LOCKED_OUT", "OTP_LOGIN_FAIL", "FAILED_LOGIN_ATTEMPT"])
    ).count()
    
    # Retrieve details
    locked_accounts = db.query(User).filter(or_(User.status == "LOCKED", User.is_locked == True)).all()
    failed_logs = db.query(AuditLog).filter(
        AuditLog.action.in_(["USER_LOCKED_OUT", "OTP_LOGIN_FAIL", "FAILED_LOGIN_ATTEMPT"])
    ).order_by(AuditLog.timestamp.desc()).limit(10).all()
    
    return {
        "locked_accounts_count": locked_accounts_count,
        "failed_attempts_total": int(failed_attempts_total),
        "suspicious_activities_count": suspicious_activities,
        "locked_accounts": [
            {"id": u.id, "full_name": u.full_name, "email": u.email, "failed_attempts": u.failed_login_attempts} for u in locked_accounts
        ],
        "suspicious_activities": [
            {"id": l.id, "timestamp": l.timestamp, "action": l.action, "user_name": l.user.full_name if l.user else "System"} for l in failed_logs
        ]
    }

@router.get("/security/login-history", dependencies=[admin_guard])
def get_login_history(db: Session = Depends(get_db)):
    logs = db.query(AuditLog).filter(
        AuditLog.action.in_(["OTP_LOGIN_SUCCESS", "OTP_LOGIN_REQUESTED", "USER_LOCKED_OUT"])
    ).order_by(AuditLog.timestamp.desc()).limit(30).all()
    
    return [
        {
            "id": l.id,
            "timestamp": l.timestamp,
            "user_name": l.user.full_name if l.user else "System",
            "user_email": l.user.email if l.user else "",
            "action": l.action,
            "ip_address": l.ip_address
        } for l in logs
    ]

@router.post("/security/force-logout/{user_id}", dependencies=[admin_guard])
def force_logout_user(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    audit_service.log_action(db, user_id, "FORCE_LOGOUT_BY_ADMIN", "AUTH")
    audit_service.log_action(db, current_user.id, f"USER_FORCE_LOGOUT: Admin forced session invalidation for user {user.email}.", "ADMIN")
    return {"message": f"Force logout session triggered for {user.email}"}

# --------------------------------------------------------------------------
# REPORT CENTER GENERATOR
# --------------------------------------------------------------------------
@router.get("/reports/generate", dependencies=[admin_guard])
def generate_admin_report(report_type: str, db: Session = Depends(get_db)):
    output = StringIO()
    writer = csv.writer(output)
    
    if report_type == "USERS":
        writer.writerow(["User ID", "Full Name", "Email", "Role", "Status", "Active State", "Verified State", "Created At"])
        users = db.query(User).all()
        for u in users:
            writer.writerow([u.id, u.full_name, u.email, u.role, u.status, u.is_active, u.is_verified, u.created_at])
            
    elif report_type == "ROLES":
        writer.writerow(["Role ID", "Role Name", "Permission Mapped Code"])
        roles = db.query(Role).all()
        for r in roles:
            for p in r.permissions:
                writer.writerow([r.id, r.name, p.code])
                
    elif report_type == "ACTIVITIES":
        writer.writerow(["Log ID", "Timestamp", "User Email", "Module", "ActionPerformed"])
        logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).all()
        for l in logs:
            writer.writerow([l.id, l.timestamp, l.user.email if l.user else "System", l.module, l.action])
            
    elif report_type == "SECURITY":
        writer.writerow(["User ID", "User Name", "Email", "Failed Login Attempts", "Locked State"])
        users = db.query(User).all()
        for u in users:
            writer.writerow([u.id, u.full_name, u.email, u.failed_login_attempts, u.is_locked])
            
    else:
        # Default fallback config log
        writer.writerow(["Config Key", "Config Value"])
        settings = db.query(SystemSetting).all()
        for s in settings:
            writer.writerow([s.config_key, s.config_value])
            
    output.seek(0)
    
    headers = {
        'Content-Disposition': f'attachment; filename="admin_report_{report_type.lower()}_{int(datetime.datetime.utcnow().timestamp())}.csv"',
        'Content-Type': 'text/csv',
    }
    return StreamingResponse(iter([output.getvalue()]), headers=headers)

# --------------------------------------------------------------------------
# SUPPORT MANAGEMENT
# --------------------------------------------------------------------------
@router.get("/tickets", dependencies=[admin_guard])
def list_support_tickets_admin(db: Session = Depends(get_db)):
    tix = db.query(SupportTicket).order_by(SupportTicket.created_at.desc()).all()
    return [
        {
            "id": t.id,
            "employee_id": t.employee_id,
            "employee_name": t.employee.full_name if t.employee else "System",
            "title": t.title,
            "description": t.description,
            "status": t.status,
            "priority": getattr(t, "priority", "LOW"),
            "assigned_to_id": getattr(t, "assigned_to_id", None),
            "assigned_to_name": t.assigned_to.full_name if getattr(t, "assigned_to", None) else "Unassigned",
            "created_at": t.created_at
        } for t in tix
    ]

@router.put("/tickets/{ticket_id}/assign", dependencies=[admin_guard])
def assign_support_ticket(
    ticket_id: int,
    assigned_to_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ticket = db.query(SupportTicket).filter(SupportTicket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    ticket.assigned_to_id = assigned_to_id
    db.commit()
    
    assignee = db.query(User).filter(User.id == assigned_to_id).first() if assigned_to_id else None
    assignee_email = assignee.email if assignee else "Unassigned"
    
    audit_service.log_action(db, current_user.id, f"SUPPORT_TICKET_ASSIGNED: Ticket {ticket_id} assigned to {assignee_email}.", "ADMIN")
    return {"message": f"Support ticket successfully assigned to {assignee_email}"}

@router.put("/tickets/{ticket_id}/escalate", dependencies=[admin_guard])
def escalate_support_ticket(
    ticket_id: int,
    priority: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ticket = db.query(SupportTicket).filter(SupportTicket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    ticket.priority = priority.upper()
    db.commit()
    
    audit_service.log_action(db, current_user.id, f"SUPPORT_TICKET_ESCALATED: Ticket {ticket_id} priority set to {priority.upper()}.", "ADMIN")
    return {"message": f"Support ticket priority set to {priority.upper()}"}

@router.put("/tickets/{ticket_id}/close", dependencies=[admin_guard])
def close_support_ticket(
    ticket_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ticket = db.query(SupportTicket).filter(SupportTicket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    ticket.status = "CLOSED"
    db.commit()
    
    audit_service.log_action(db, current_user.id, f"SUPPORT_TICKET_CLOSED: Ticket {ticket_id} resolved/closed by admin.", "ADMIN")
    return {"message": "Support ticket successfully closed"}

# --------------------------------------------------------------------------
# SYSTEM SETTINGS
# --------------------------------------------------------------------------
@router.get("/settings", dependencies=[admin_guard])
def get_global_system_settings(db: Session = Depends(get_db)):
    settings = db.query(SystemSetting).all()
    return {s.config_key: s.config_value for s in settings}

@router.put("/settings", dependencies=[admin_guard])
def update_global_system_settings(
    settings_dict: Dict[str, str],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    for key, value in settings_dict.items():
        setting = db.query(SystemSetting).filter(SystemSetting.config_key == key).first()
        if setting:
            setting.config_value = value
        else:
            new_setting = SystemSetting(config_key=key, config_value=value)
            db.add(new_setting)
            
    db.commit()
    audit_service.log_action(db, current_user.id, "SYSTEM_SETTINGS_BULK_UPDATED: Updated system configuration parameters.", "ADMIN")
    return {"message": "System settings updated successfully"}
