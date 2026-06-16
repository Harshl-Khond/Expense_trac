import datetime
from sqlalchemy import Column, Integer, Numeric, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class AdvanceSettlement(Base):
    __tablename__ = "advance_settlements"

    id = Column(Integer, primary_key=True, index=True)
    advance_id = Column(Integer, ForeignKey("advance_requests.id", ondelete="CASCADE"), unique=True, nullable=False)
    actual_amount = Column(Numeric(10, 2), nullable=False)
    balance_amount = Column(Numeric(10, 2), nullable=False) # requested_amount - actual_amount (positive: return money, negative: request reimbursement)
    status = Column(String, default="PENDING_VERIFICATION", nullable=False)
    # PENDING_VERIFICATION, VERIFIED, REJECTED
    receipt_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    advance = relationship("AdvanceRequest", back_populates="settlement")
