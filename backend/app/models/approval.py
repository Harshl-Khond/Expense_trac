import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class Approval(Base):
    __tablename__ = "approvals"

    id = Column(Integer, primary_key=True, index=True)
    reference_id = Column(Integer, nullable=False) # ID of expense_claim or advance_request
    reference_type = Column(String, nullable=False) # EXPENSE, ADVANCE, SETTLEMENT
    approver_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    status = Column(String, nullable=False) # APPROVED, REJECTED, VERIFIED
    remarks = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    approver = relationship("User", back_populates="approvals")
