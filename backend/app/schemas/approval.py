from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class ApprovalSubmit(BaseModel):
    status: str = Field(..., description="APPROVED or REJECTED or VERIFIED")
    remarks: Optional[str] = None
    approved_amount: Optional[float] = None # Relevant for advances if they approve a different amount

class ApprovalResponse(BaseModel):
    id: int
    reference_id: int
    reference_type: str
    approver_id: int
    approver_name: Optional[str] = None
    status: str
    remarks: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
