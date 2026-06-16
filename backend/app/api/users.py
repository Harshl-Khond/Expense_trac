from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.user import UserResponse, UserUpdate
from app.models.user import User
from app.core.security import get_password_hash
from app.middleware.role_guard import get_current_user, RoleGuard
from app.services import audit_service
from typing import List, Optional

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/me", response_model=UserResponse)
def read_current_user(current_user: User = Depends(get_current_user)):
    return current_user

@router.get("/managers", response_model=List[UserResponse])
def get_managers_list(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(User).filter(User.role == "MANAGER", User.is_active == True).all()

@router.put("/me", response_model=UserResponse)
def update_profile(
    req: UserUpdate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    updates = req.dict(exclude_unset=True)
    if "full_name" in updates and updates["full_name"] is not None:
        current_user.full_name = updates["full_name"]
    if "email" in updates and updates["email"] is not None:
        # Check if email is already taken
        exists = db.query(User).filter(User.email == updates["email"], User.id != current_user.id).first()
        if exists:
            raise HTTPException(status_code=400, detail="Email is already in use")
        current_user.email = updates["email"]
    if "manager_id" in updates:
        current_user.manager_id = updates["manager_id"]
        
    db.commit()
    db.refresh(current_user)
    
    audit_service.log_action(db, current_user.id, "PROFILE_UPDATED", "USER")
    return current_user

@router.get("/", response_model=List[UserResponse])
def read_all_users(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(RoleGuard(["ADMIN"])),
    db: Session = Depends(get_db)
):
    return db.query(User).offset(skip).limit(limit).all()

@router.put("/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: int,
    role: str,
    current_user: User = Depends(RoleGuard(["ADMIN"])),
    db: Session = Depends(get_db)
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    new_role = role.upper()
    if new_role not in ["EMPLOYEE", "MANAGER", "FINANCE", "ADMIN", "AUDITOR"]:
        raise HTTPException(status_code=400, detail="Invalid role specified")
        
    target_user.role = new_role
    db.commit()
    db.refresh(target_user)
    
    audit_service.log_action(
        db, current_user.id, f"ROLE_UPDATED: User {user_id} assigned role {new_role}", "ADMIN"
    )
    return target_user

@router.put("/{user_id}/status", response_model=UserResponse)
def toggle_user_status(
    user_id: int,
    is_active: bool,
    current_user: User = Depends(RoleGuard(["ADMIN"])),
    db: Session = Depends(get_db)
):
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    target_user.is_active = is_active
    db.commit()
    db.refresh(target_user)
    
    status_str = "ACTIVATED" if is_active else "DEACTIVATED"
    audit_service.log_action(
        db, current_user.id, f"USER_STATUS_CHANGED: User {user_id} set to {status_str}", "ADMIN"
    )
    return target_user
