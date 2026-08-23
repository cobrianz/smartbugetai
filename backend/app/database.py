"""
Database configuration.

Defaults to a local SQLite file so the app runs with zero external setup.
To use PostgreSQL instead, set DATABASE_URL in your .env file, e.g.:

    DATABASE_URL=postgresql://user:password@localhost:5432/smartbudget

SQLAlchemy handles both identically, so no code changes are needed to switch.
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./smartbudget.db")

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
