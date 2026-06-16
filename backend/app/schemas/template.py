from pydantic import BaseModel, Field
from datetime import datetime

class RequestTemplateCreate(BaseModel):
    template_name: str = Field(..., min_length=3, max_length=100)
    request_type: str = Field(..., description="ADVANCE or REIMBURSEMENT")
    data: str = Field(..., description="JSON string containing form state")

class RequestTemplateResponse(BaseModel):
    id: int
    employee_id: int
    template_name: str
    request_type: str
    data: str
    created_at: datetime

    class Config:
        from_attributes = True
