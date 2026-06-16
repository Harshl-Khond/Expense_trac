from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional

class CommentCreate(BaseModel):
    reference_id: int
    reference_type: str = Field(..., description="EXPENSE or ADVANCE or TICKET")
    comment_text: str = Field(..., min_length=1)

class CommentResponse(BaseModel):
    id: int
    reference_id: int
    reference_type: str
    user_id: int
    user_name: Optional[str] = None
    comment_text: str
    created_at: datetime

    class Config:
        from_attributes = True
