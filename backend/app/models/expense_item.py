from sqlalchemy import Column, Integer, Numeric, String, Date, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base

class ExpenseItem(Base):
    __tablename__ = "expense_items"

    id = Column(Integer, primary_key=True, index=True)
    claim_id = Column(Integer, ForeignKey("expense_claims.id", ondelete="CASCADE"), nullable=False)
    vendor = Column(String, nullable=False)
    amount = Column(Numeric(10, 2), nullable=False)
    date = Column(Date, nullable=False)
    category = Column(String, nullable=False) # TRAVEL, MEALS, EQUIPMENT, OTHER, etc.
    description = Column(String, nullable=True)

    # Relationships
    claim = relationship("ExpenseClaim", back_populates="items")
