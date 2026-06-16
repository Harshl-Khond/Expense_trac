import datetime
from sqlalchemy import Column, Integer, String, Numeric, DateTime
from app.core.database import Base

class PaymentBatch(Base):
    __tablename__ = "payment_batches"

    id = Column(Integer, primary_key=True, index=True)
    batch_name = Column(String, nullable=False)
    total_amount = Column(Numeric(10, 2), nullable=False)
    payment_count = Column(Integer, nullable=False)
    status = Column(String, default="PENDING", nullable=False) # PENDING, PROCESSING, PAID, FAILED
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
