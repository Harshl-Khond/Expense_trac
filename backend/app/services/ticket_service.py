from sqlalchemy.orm import Session
from app.models.ticket import SupportTicket
from app.schemas.ticket import SupportTicketCreate
from typing import List

def create_ticket(db: Session, employee_id: int, req: SupportTicketCreate) -> SupportTicket:
    ticket = SupportTicket(
        employee_id=employee_id,
        title=req.title,
        description=req.description,
        status="OPEN"
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)
    return ticket

def get_employee_tickets(db: Session, employee_id: int) -> List[SupportTicket]:
    return db.query(SupportTicket).filter(SupportTicket.employee_id == employee_id).order_by(SupportTicket.created_at.desc()).all()

def get_all_tickets(db: Session) -> List[SupportTicket]:
    return db.query(SupportTicket).order_by(SupportTicket.created_at.desc()).all()

def update_status(db: Session, ticket_id: int, status: str) -> bool:
    ticket = db.query(SupportTicket).filter(SupportTicket.id == ticket_id).first()
    if ticket:
        ticket.status = status.upper()
        db.commit()
        return True
    return False
