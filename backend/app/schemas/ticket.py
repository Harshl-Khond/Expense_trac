from pydantic import BaseModel, Field
from datetime import datetime

class SupportTicketCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=150)
    description: str = Field(..., min_length=5, max_length=1000)

class SupportTicketResponse(BaseModel):
    id: int
    employee_id: int
    title: str
    description: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True
