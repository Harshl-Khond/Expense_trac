from sqlalchemy import text
from sqlalchemy.orm import Session
from app.models.admin_models import (
    Role, Permission, ExpenseCategory, ApprovalWorkflow,
    NotificationTemplate, MasterData, SystemSetting
)

def seed_default_data(db: Session):
    """Seed the database with defaults if they do not exist."""
    print("Seeding default data...")
    
    # 1. Seed Permissions
    permissions_list = [
        {"code": "CREATE_CLAIM", "description": "Submit expense claims, advance requests, and pre-approvals"},
        {"code": "APPROVE_CLAIM", "description": "Approve or reject expense requests assigned in workflow"},
        {"code": "VERIFY_BILL", "description": "Verify physical/digital receipts and audit line items"},
        {"code": "PROCESS_PAYMENT", "description": "Authorize and trigger payouts for approved expenses"},
        {"code": "MANAGE_USERS", "description": "Create, edit, lock/unlock system user accounts"},
        {"code": "MANAGE_ROLES", "description": "Configure system roles and permission mapping"},
        {"code": "MANAGE_CATEGORIES", "description": "Configure active expense categories"},
        {"code": "MANAGE_WORKFLOWS", "description": "Configure workflow approval sequences"},
        {"code": "MANAGE_SETTINGS", "description": "Configure company info, localization, and SMTP"},
        {"code": "VIEW_AUDIT", "description": "View system audit trails and logs"},
    ]
    
    for perm_data in permissions_list:
        existing = db.query(Permission).filter(Permission.code == perm_data["code"]).first()
        if not existing:
            new_perm = Permission(code=perm_data["code"], description=perm_data["description"])
            db.add(new_perm)
    db.commit()

    # 2. Seed Roles and map default permissions
    roles_mapping = {
        "ADMIN": ["CREATE_CLAIM", "APPROVE_CLAIM", "VERIFY_BILL", "PROCESS_PAYMENT", "MANAGE_USERS", "MANAGE_ROLES", "MANAGE_CATEGORIES", "MANAGE_WORKFLOWS", "MANAGE_SETTINGS", "VIEW_AUDIT"],
        "EMPLOYEE": ["CREATE_CLAIM"],
        "MANAGER": ["CREATE_CLAIM", "APPROVE_CLAIM"],
        "FINANCE": ["CREATE_CLAIM", "VERIFY_BILL", "PROCESS_PAYMENT"],
        "AUDITOR": ["VIEW_AUDIT"],
    }
    
    for role_name, perm_codes in roles_mapping.items():
        role = db.query(Role).filter(Role.name == role_name).first()
        if not role:
            role = Role(name=role_name, description=f"Default {role_name} Role")
            db.add(role)
            db.commit()
            db.refresh(role)
        
        # Associate permissions (strictly overwrite to maintain default configuration integrity)
        role_permissions_to_add = []
        for code in perm_codes:
            perm = db.query(Permission).filter(Permission.code == code).first()
            if perm:
                role_permissions_to_add.append(perm)
        role.permissions = role_permissions_to_add
        db.commit()

    # 3. Seed Base Expense Categories
    categories_list = [
        {"name": "TRAVEL", "display_name": "Travel & Commute"},
        {"name": "MEALS", "display_name": "Meals & Dining"},
        {"name": "LODGING", "display_name": "Lodging & Hotel"},
        {"name": "EQUIPMENT", "display_name": "Office Equipment & Software"},
        {"name": "OTHERS", "display_name": "Other Miscellaneous"},
    ]
    for cat in categories_list:
        existing = db.query(ExpenseCategory).filter(ExpenseCategory.name == cat["name"]).first()
        if not existing:
            db.add(ExpenseCategory(name=cat["name"], display_name=cat["display_name"], is_enabled=True))
    db.commit()

    # 4. Seed Default Approval Workflows
    workflows_list = [
        {"name": "REIMBURSEMENT", "sequence": ["MANAGER", "FINANCE"], "escalation_days": 3},
        {"name": "ADVANCE", "sequence": ["MANAGER", "FINANCE"], "escalation_days": 3},
        {"name": "SETTLEMENT", "sequence": ["MANAGER", "FINANCE"], "escalation_days": 3},
    ]
    for wf in workflows_list:
        existing = db.query(ApprovalWorkflow).filter(ApprovalWorkflow.name == wf["name"]).first()
        if not existing:
            db.add(ApprovalWorkflow(
                name=wf["name"],
                sequence=wf["sequence"],
                escalation_days=wf["escalation_days"],
                is_active=True
            ))
    db.commit()

    # 5. Seed Global System Settings
    settings_list = [
        {"config_key": "SMTP_SERVER", "config_value": "smtp.gmail.com"},
        {"config_key": "SMTP_PORT", "config_value": "587"},
        {"config_key": "SMTP_EMAIL", "config_value": "hkhond9404@gmail.com"},
        {"config_key": "SMTP_PASSWORD", "config_value": "riyfywmjggazvycl"},
        {"config_key": "COMPANY_NAME", "config_value": "Acme Corp Enterprise"},
        {"config_key": "CURRENCY", "config_value": "INR"},
        {"config_key": "SESSION_TIMEOUT_MINUTES", "config_value": "60"},
    ]
    for setting in settings_list:
        existing = db.query(SystemSetting).filter(SystemSetting.config_key == setting["config_key"]).first()
        if not existing:
            db.add(SystemSetting(config_key=setting["config_key"], config_value=setting["config_value"]))
    db.commit()

    # 6. Seed Master Data Dropdowns
    master_list = [
        {"category": "PAYMENT_MODE", "value": "UPI"},
        {"category": "PAYMENT_MODE", "value": "BANK_TRANSFER"},
        {"category": "PAYMENT_MODE", "value": "CASH"},
        {"category": "SETTLEMENT_TYPE", "value": "ADVANCE_DEDUCTION"},
        {"category": "SETTLEMENT_TYPE", "value": "DIRECT_PAYOUT"},
    ]
    for master in master_list:
        existing = db.query(MasterData).filter(
            MasterData.category == master["category"], 
            MasterData.value == master["value"]
        ).first()
        if not existing:
            db.add(MasterData(category=master["category"], value=master["value"], is_active=True))
    db.commit()

    # 7. Seed Default Notification Templates
    templates_list = [
        {
            "name": "CLAIM_SUBMITTED",
            "subject": "New Expense Claim Submitted - #{claim_id}",
            "body_template": "Hello {approver_name},\n\nA new expense claim #{claim_id} for amount {amount} has been submitted by {employee_name} and requires your approval.\n\nDescription: {description}\n\nThank you,\nExpense System"
        },
        {
            "name": "CLAIM_APPROVED",
            "subject": "Expense Claim Approved - #{claim_id}",
            "body_template": "Hello {employee_name},\n\nYour expense claim #{claim_id} for amount {amount} has been approved.\n\nThank you,\nExpense System"
        },
        {
            "name": "CLAIM_REJECTED",
            "subject": "Expense Claim Rejected - #{claim_id}",
            "body_template": "Hello {employee_name},\n\nYour expense claim #{claim_id} for amount {amount} has been rejected.\n\nComments: {comments}\n\nThank you,\nExpense System"
        }
    ]
    for temp in templates_list:
        existing = db.query(NotificationTemplate).filter(NotificationTemplate.name == temp["name"]).first()
        if not existing:
            db.add(NotificationTemplate(
                name=temp["name"],
                subject=temp["subject"],
                body_template=temp["body_template"],
                is_enabled=True
            ))
    db.commit()

    # 8. Seed Default ADMIN User
    from app.models.user import User
    from app.core.security import get_password_hash
    from app.core.config import settings
    admin_user = db.query(User).filter(User.role == "ADMIN").first()
    if not admin_user:
        print("Seeding default ADMIN user...")
        hashed_pwd = get_password_hash(settings.ADMIN_PASSWORD)
        db_admin = User(
            full_name="System Admin",
            email=settings.ADMIN_EMAIL,
            password_hash=hashed_pwd,
            role="ADMIN",
            status="ACTIVE",
            is_active=True,
            is_verified=True
        )
        db.add(db_admin)
        db.commit()
        
    print("Database seeding completed.")
