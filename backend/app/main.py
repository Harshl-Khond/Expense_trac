from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.core.config import settings
from app.core.database import engine, Base
from app.api import auth, users, expenses, advances, approvals, payments, reports, audit, pre_approvals, tickets, templates, notifications, profile, manager_api, finance_api, auditor_api, admin_api
import os

# Initialize database tables if they do not exist
try:
    Base.metadata.create_all(bind=engine)
    # Seed default data
    from app.core.database import SessionLocal
    from app.services.admin_service import seed_default_data
    db = SessionLocal()
    try:
        seed_default_data(db)
        # Dynamic alter table check compatible with PostgreSQL and SQLite
        from sqlalchemy import text
        if settings.DATABASE_URL.startswith("sqlite"):
            inspector = db.execute(text("PRAGMA table_info(payments)")).fetchall()
            column_names = [col[1] for col in inspector]
        else:
            inspector = db.execute(text(
                "SELECT column_name FROM information_schema.columns WHERE table_name='payments'"
            )).fetchall()
            column_names = [col[0] for col in inspector]
            
        if "batch_id" not in column_names:
            print("Adding batch_id column to payments table...")
            db.execute(text("ALTER TABLE payments ADD COLUMN batch_id INTEGER"))
            db.commit()

        # Dynamic alter table check for advance_settlements.receipt_url
        if settings.DATABASE_URL.startswith("sqlite"):
            inspector_settle = db.execute(text("PRAGMA table_info(advance_settlements)")).fetchall()
            columns_settle = [col[1] for col in inspector_settle]
        else:
            inspector_settle = db.execute(text(
                "SELECT column_name FROM information_schema.columns WHERE table_name='advance_settlements'"
            )).fetchall()
            columns_settle = [col[0] for col in inspector_settle]
            
        if "receipt_url" not in columns_settle:
            print("Adding receipt_url column to advance_settlements table...")
            db.execute(text("ALTER TABLE advance_settlements ADD COLUMN receipt_url VARCHAR"))
            db.commit()

        # Dynamic alter table checks for users table
        if settings.DATABASE_URL.startswith("sqlite"):
            inspector_users = db.execute(text("PRAGMA table_info(users)")).fetchall()
            columns_users = [col[1] for col in inspector_users]
        else:
            inspector_users = db.execute(text(
                "SELECT column_name FROM information_schema.columns WHERE table_name='users'"
            )).fetchall()
            columns_users = [col[0] for col in inspector_users]

        if "status" not in columns_users:
            print("Adding status column to users...")
            db.execute(text("ALTER TABLE users ADD COLUMN status VARCHAR(50) DEFAULT 'ACTIVE' NOT NULL"))
            db.commit()
        if "approved_by" not in columns_users:
            print("Adding approved_by column to users...")
            db.execute(text("ALTER TABLE users ADD COLUMN approved_by INTEGER REFERENCES users(id) ON DELETE SET NULL"))
            db.commit()
        if "approved_at" not in columns_users:
            print("Adding approved_at column to users...")
            db.execute(text("ALTER TABLE users ADD COLUMN approved_at TIMESTAMP"))
            db.commit()
        if "created_by" not in columns_users:
            print("Adding created_by column to users...")
            db.execute(text("ALTER TABLE users ADD COLUMN created_by INTEGER REFERENCES users(id) ON DELETE SET NULL"))
            db.commit()
        if "last_login" not in columns_users:
            print("Adding last_login column to users...")
            db.execute(text("ALTER TABLE users ADD COLUMN last_login TIMESTAMP"))
            db.commit()
        if "locked_until" not in columns_users:
            print("Adding locked_until column to users...")
            db.execute(text("ALTER TABLE users ADD COLUMN locked_until TIMESTAMP"))
            db.commit()

        # Dynamic alter table checks for support_tickets table
        if settings.DATABASE_URL.startswith("sqlite"):
            inspector_tix = db.execute(text("PRAGMA table_info(support_tickets)")).fetchall()
            columns_tix = [col[1] for col in inspector_tix]
        else:
            inspector_tix = db.execute(text(
                "SELECT column_name FROM information_schema.columns WHERE table_name='support_tickets'"
            )).fetchall()
            columns_tix = [col[0] for col in inspector_tix]

        if "assigned_to_id" not in columns_tix:
            print("Adding assigned_to_id column to support_tickets...")
            db.execute(text("ALTER TABLE support_tickets ADD COLUMN assigned_to_id INTEGER REFERENCES users(id) ON DELETE SET NULL"))
            db.commit()
        if "priority" not in columns_tix:
            print("Adding priority column to support_tickets...")
            db.execute(text("ALTER TABLE support_tickets ADD COLUMN priority VARCHAR(50) DEFAULT 'LOW' NOT NULL"))
            db.commit()
    finally:
        db.close()
except Exception as e:
    print(f"Database table initialization or seeding failed: {e}")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Enterprise Expense Tracker System API",
    version="1.0.0"
)

# CORS configuration
origins = [
    settings.FRONTEND_URL,
    "http://localhost:5173", # standard Vite port
    "http://127.0.0.1:5173",
    "http://localhost:3000"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure upload directory exists and mount it
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Include routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(expenses.router)
app.include_router(advances.router)
app.include_router(approvals.router)
app.include_router(payments.router)
app.include_router(reports.router)
app.include_router(audit.router)
app.include_router(pre_approvals.router)
app.include_router(tickets.router)
app.include_router(templates.router)
app.include_router(notifications.router)
app.include_router(profile.router)
app.include_router(manager_api.router)
app.include_router(finance_api.router)
app.include_router(auditor_api.router)
app.include_router(admin_api.router)



@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Enterprise Expense Tracker System",
        "documentation": "/docs"
    }
