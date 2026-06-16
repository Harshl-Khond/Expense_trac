from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.advance import AdvanceRequestCreate, AdvanceRequestResponse, AdvanceSettlementCreate, AdvanceSettlementResponse
from app.models.user import User
from app.middleware.role_guard import get_current_user, RoleGuard
from app.services import advance_service
from typing import List, Optional

router = APIRouter(prefix="/advances", tags=["Advances"])

@router.post("/", response_model=AdvanceRequestResponse, status_code=status.HTTP_201_CREATED)
def request_cash_advance(
    req: AdvanceRequestCreate,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    return advance_service.create_advance(db, current_user.id, req)

@router.get("/my", response_model=List[AdvanceRequestResponse])
def get_my_advances(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    return advance_service.get_employee_advances(db, current_user.id, skip, limit)

@router.get("/", response_model=List[AdvanceRequestResponse])
def get_all_advances(
    status_filter: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(RoleGuard(["MANAGER", "FINANCE", "ADMIN", "AUDITOR"])),
    db: Session = Depends(get_db)
):
    return advance_service.get_all_advances(db, status_filter, skip, limit)

@router.get("/{advance_id}", response_model=AdvanceRequestResponse)
def get_advance_details(
    advance_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    advance = advance_service.get_advance(db, advance_id)
    if not advance:
        raise HTTPException(status_code=404, detail="Advance request not found")
        
    if current_user.role == "EMPLOYEE" and advance.employee_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view this request")
        
    return advance

@router.post("/{advance_id}/settle", response_model=AdvanceSettlementResponse)
def settle_advance_request(
    advance_id: int,
    req: AdvanceSettlementCreate,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    return advance_service.submit_settlement(db, current_user.id, advance_id, req)
