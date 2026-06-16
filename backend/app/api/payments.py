from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.payment import PaymentCreate, PaymentResponse
from app.models.user import User
from app.middleware.role_guard import RoleGuard
from app.services import payment_service
from typing import List

router = APIRouter(prefix="/payments", tags=["Payments"])

@router.post("/expense", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
def pay_expense_claim(
    req: PaymentCreate,
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    return payment_service.process_expense_payment(db, current_user.id, req)

@router.post("/advance", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
def pay_advance_request(
    req: PaymentCreate,
    current_user: User = Depends(RoleGuard(["FINANCE"])),
    db: Session = Depends(get_db)
):
    return payment_service.process_advance_payout(db, current_user.id, req)

@router.get("/", response_model=List[PaymentResponse])
def list_payments_history(
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(RoleGuard(["FINANCE", "ADMIN", "AUDITOR"])),
    db: Session = Depends(get_db)
):
    return payment_service.get_payments(db, skip, limit)
