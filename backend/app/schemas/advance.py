from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class AdvanceSettlementCreate(BaseModel):
    actual_amount: float = Field(..., ge=0)
    receipt_url: Optional[str] = None

class AdvanceSettlementResponse(BaseModel):
    id: int
    advance_id: int
    actual_amount: float
    balance_amount: float
    status: str
    receipt_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class AdvanceRequestCreate(BaseModel):
    requested_amount: float = Field(..., gt=0)
    purpose: str = Field(..., min_length=5, max_length=500)
    quotation_url: Optional[str] = None

class AdvanceRequestResponse(BaseModel):
    id: int
    employee_id: int
    employee_name: Optional[str] = None
    requested_amount: float
    approved_amount: Optional[float] = None
    status: str
    purpose: str
    quotation_url: Optional[str] = None
    created_at: datetime
    settlement: Optional[AdvanceSettlementResponse] = None

    class Config:
        from_attributes = True
