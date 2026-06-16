import os
import sys
from sqlalchemy import text

# Add backend directory to Python path
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from app.core.database import SessionLocal, Base, engine
from app.models import * # Load all models

def reset_database():
    print("WARNING: This will drop all tables and recreate them in your configured database!")
    confirm = input("Are you sure you want to proceed? (y/N): ")
    if confirm.lower() != 'y':
        print("Reset aborted.")
        return

    db = SessionLocal()
    try:
        print("Performing CASCADE schema reset...")
        db.execute(text("DROP SCHEMA IF EXISTS public CASCADE;"))
        db.execute(text("CREATE SCHEMA public;"))
        db.execute(text("GRANT ALL ON SCHEMA public TO public;"))
        db.commit()
        
        print("Creating fresh table schemas...")
        Base.metadata.create_all(bind=engine)
        print("Database tables initialized successfully!")
    except Exception as e:
        db.rollback()
        print(f"Error resetting database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    reset_database()
