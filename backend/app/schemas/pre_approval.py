from pydantic import BaseModel, Field
from datetime import datetime

from typing import Optional

class PreApprovalCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=150)
    estimated_amount: float = Field(..., gt=0)
    purpose: str = Field(..., min_length=5, max_length=1000)
    quotation_url: Optional[str] = None

class PreApprovalResponse(BaseModel):
    id: int
    employee_id: int
    title: str
    estimated_amount: float
    purpose: str
    status: str
    quotation_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
