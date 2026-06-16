from sqlalchemy.orm import Session
from app.models.audit_log import AuditLog
from typing import Optional

def log_action(db: Session, user_id: Optional[int], action: str, module: str, ip_address: Optional[str] = None):
    try:
        log = AuditLog(
            user_id=user_id,
            action=action,
            module=module,
            ip_address=ip_address
        )
        db.add(log)
        db.commit()
        db.refresh(log)
        return log
    except Exception as e:
        db.rollback()
        print(f"Failed to write audit log: {e}")
        return None

def get_all_logs(db: Session, skip: int = 0, limit: int = 100):
    return db.query(AuditLog).order_by(AuditLog.timestamp.desc()).offset(skip).limit(limit).all()
