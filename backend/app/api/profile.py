from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.bank_profile import BankProfileUpdate, BankProfileResponse
from app.models.bank_profile import UserBankProfile
from app.models.user import User
from app.middleware.role_guard import get_current_user
from typing import Any, Dict

router = APIRouter(prefix="/profile", tags=["User Profile"])

@router.get("/", response_model=Dict[str, Any])
def get_user_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(UserBankProfile).filter(UserBankProfile.user_id == current_user.id).first()
    
    bank_info = None
    if profile:
        bank_info = {
            "mobile_number": profile.mobile_number,
            "bank_name": profile.bank_name,
            "account_number": profile.account_number,
            "ifsc_code": profile.ifsc_code,
            "upi_id": profile.upi_id,
            "avatar_url": profile.avatar_url
        }
    else:
        bank_info = {
            "mobile_number": None,
            "bank_name": None,
            "account_number": None,
            "ifsc_code": None,
            "upi_id": None,
            "avatar_url": None
        }

    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role,
        "is_active": current_user.is_active,
        "manager_id": current_user.manager_id,
        "bank_profile": bank_info
    }

@router.put("/", response_model=BankProfileResponse)
def update_user_bank_profile(
    req: BankProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(UserBankProfile).filter(UserBankProfile.user_id == current_user.id).first()
    if not profile:
        profile = UserBankProfile(user_id=current_user.id)
        db.add(profile)
        
    if req.mobile_number is not None:
        profile.mobile_number = req.mobile_number
    if req.bank_name is not None:
        profile.bank_name = req.bank_name
    if req.account_number is not None:
        profile.account_number = req.account_number
    if req.ifsc_code is not None:
        profile.ifsc_code = req.ifsc_code
    if req.upi_id is not None:
        profile.upi_id = req.upi_id
    if req.avatar_url is not None:
        profile.avatar_url = req.avatar_url
        
    db.commit()
    db.refresh(profile)
    return profile
