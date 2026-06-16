import datetime
from sqlalchemy import Column, Integer, Numeric, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class AdvanceRequest(Base):
    __tablename__ = "advance_requests"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    requested_amount = Column(Numeric(10, 2), nullable=False)
    approved_amount = Column(Numeric(10, 2), nullable=True)
    status = Column(String, default="PENDING", nullable=False)
    # PENDING, APPROVED_BY_MANAGER, REJECTED_BY_MANAGER, PAID, SETTLEMENT_PENDING, SETTLED
    purpose = Column(String, nullable=False)
    quotation_url = Column(String, nullable=True)
    pre_approval_id = Column(Integer, ForeignKey("pre_approvals.id", ondelete="SET NULL"), nullable=True)
    travel_details = Column(String, nullable=True) # Text representation of travel parameters
    event_details = Column(String, nullable=True) # Text representation of event parameters
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    employee = relationship("User", back_populates="advances")
    settlement = relationship("AdvanceSettlement", uselist=False, back_populates="advance", cascade="all, delete-orphan")
