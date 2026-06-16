from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.audit import AuditLogResponse
from app.models.user import User
from app.middleware.role_guard import RoleGuard
from app.services import audit_service
from typing import List

router = APIRouter(prefix="/audit", tags=["System Audit Logs"])

@router.get("/", response_model=List[AuditLogResponse])
def get_audit_logs(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(RoleGuard(["ADMIN", "AUDITOR"])),
    db: Session = Depends(get_db)
):
    logs = audit_service.get_all_logs(db, skip, limit)
    
    # Resolve names
    for log in logs:
        if log.user_id:
            usr = db.query(User).filter(User.id == log.user_id).first()
            log.user_name = usr.full_name if usr else "Unknown User"
        else:
            log.user_name = "System"
            
    return logs
