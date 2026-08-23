from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.database import get_db
from app.models.models import Transaction, User, CATEGORIES
from app.schemas.schemas import TransactionCreate, TransactionOut
from app.services.auth_service import get_current_user

router = APIRouter(prefix="/api/transactions", tags=["transactions"])


@router.get("/categories")
def list_categories():
    return {"categories": CATEGORIES}


@router.get("", response_model=list[TransactionOut])
def list_transactions(
    month: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Transaction).filter(Transaction.user_id == current_user.id)
    transactions = query.order_by(desc(Transaction.date)).all()
    if month:
        transactions = [t for t in transactions if t.date.strftime("%Y-%m") == month]
    return transactions


@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def create_transaction(
    payload: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.category not in CATEGORIES:
        raise HTTPException(status_code=422, detail=f"Invalid category. Must be one of: {CATEGORIES}")

    transaction = Transaction(
        user_id=current_user.id,
        type=payload.type,
        description=payload.description,
        amount=payload.amount,
        category=payload.category,
        date=payload.date,
    )
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return transaction


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_transaction(
    transaction_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    transaction = (
        db.query(Transaction)
        .filter(Transaction.id == transaction_id, Transaction.user_id == current_user.id)
        .first()
    )
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")

    db.delete(transaction)
    db.commit()
    return None
