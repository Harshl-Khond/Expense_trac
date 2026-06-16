from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class PaymentCreate(BaseModel):
    expense_id: Optional[int] = None
    advance_id: Optional[int] = None
    amount: float = Field(..., gt=0)
    transaction_id: Optional[str] = Field(None, min_length=5)
    payment_mode: Optional[str] = "MANUAL"

class PaymentResponse(BaseModel):
    id: int
    expense_id: Optional[int] = None
    advance_id: Optional[int] = None
    amount: float
    status: str
    transaction_id: str
    processed_at: datetime

    class Config:
        from_attributes = True
