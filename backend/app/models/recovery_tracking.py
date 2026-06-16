import datetime
from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class RecoveryTracking(Base):
    __tablename__ = "recovery_tracking"

    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    advance_id = Column(Integer, ForeignKey("advance_requests.id", ondelete="CASCADE"), nullable=False)
    outstanding_amount = Column(Numeric(10, 2), nullable=False)
    recovery_status = Column(String, default="PENDING", nullable=False) # PENDING, REMINDER_SENT, ESCALATED, RECOVERED
    due_date = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    employee = relationship("User")
    advance = relationship("AdvanceRequest")
