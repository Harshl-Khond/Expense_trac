from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.ticket import SupportTicketCreate, SupportTicketResponse
from app.schemas.comment import CommentCreate, CommentResponse
from app.models.ticket import SupportTicket
from app.models.comment import Comment
from app.models.user import User
from app.middleware.role_guard import get_current_user, RoleGuard
from app.services import ticket_service
from typing import List

router = APIRouter(prefix="/tickets", tags=["Support Tickets"])

@router.post("/", response_model=SupportTicketResponse, status_code=status.HTTP_201_CREATED)
def create_new_support_ticket(
    req: SupportTicketCreate,
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    return ticket_service.create_ticket(db, current_user.id, req)

@router.get("/my", response_model=List[SupportTicketResponse])
def get_my_tickets(
    current_user: User = Depends(RoleGuard(["EMPLOYEE"])),
    db: Session = Depends(get_db)
):
    return ticket_service.get_employee_tickets(db, current_user.id)

@router.get("/", response_model=List[SupportTicketResponse])
def get_all_tickets_endpoint(
    current_user: User = Depends(RoleGuard(["ADMIN", "AUDITOR"])),
    db: Session = Depends(get_db)
):
    return ticket_service.get_all_tickets(db)

@router.put("/{ticket_id}/status")
def update_ticket_status(
    ticket_id: int,
    status: str,
    current_user: User = Depends(RoleGuard(["ADMIN"])),
    db: Session = Depends(get_db)
):
    success = ticket_service.update_status(db, ticket_id, status)
    if not success:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return {"message": "Ticket status updated successfully"}

@router.post("/{ticket_id}/comments", response_model=CommentResponse)
def add_ticket_comment(
    ticket_id: int,
    comment_text: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    ticket = db.query(SupportTicket).filter(SupportTicket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
        
    db_comment = Comment(
        reference_id=ticket_id,
        reference_type="TICKET",
        user_id=current_user.id,
        comment_text=comment_text
    )
    db.add(db_comment)
    db.commit()
    db.refresh(db_comment)
    
    db_comment.user_name = current_user.full_name
    return db_comment

@router.get("/{ticket_id}/comments", response_model=List[CommentResponse])
def get_ticket_comments(
    ticket_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    comments = db.query(Comment).filter(
        Comment.reference_id == ticket_id,
        Comment.reference_type == "TICKET"
    ).order_by(Comment.created_at.asc()).all()
    
    for comm in comments:
        usr = db.query(User).filter(User.id == comm.user_id).first()
        comm.user_name = usr.full_name if usr else "System"
        
    return comments
