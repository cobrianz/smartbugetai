from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Budget, Transaction, User, CATEGORIES
from app.schemas.schemas import BudgetCreate, BudgetOut
from app.services.auth_service import get_current_user
from app.analytics.analytics_service import month_summary, budget_utilization

router = APIRouter(prefix="/api/budgets", tags=["budgets"])


@router.get("", response_model=list[BudgetOut])
def list_budgets(
    month: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    budgets = (
        db.query(Budget)
        .filter(Budget.user_id == current_user.id, Budget.month == month)
        .all()
    )
    transactions = db.query(Transaction).filter(Transaction.user_id == current_user.id).all()
    summary = month_summary(transactions, month)
    return budget_utilization(budgets, summary["spending_by_category"])


@router.post("", response_model=BudgetOut, status_code=status.HTTP_201_CREATED)
def create_budget(
    payload: BudgetCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.category not in CATEGORIES:
        raise HTTPException(status_code=422, detail=f"Invalid category. Must be one of: {CATEGORIES}")

    existing = (
        db.query(Budget)
        .filter(
            Budget.user_id == current_user.id,
            Budget.category == payload.category,
            Budget.month == payload.month,
        )
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=400,
            detail=f"A budget for {payload.category} already exists for {payload.month}",
        )

    budget = Budget(
        user_id=current_user.id,
        category=payload.category,
        month=payload.month,
        limit_amount=payload.limit_amount,
    )
    db.add(budget)
    db.commit()
    db.refresh(budget)
    return BudgetOut(
        id=budget.id,
        category=budget.category,
        month=budget.month,
        limit_amount=budget.limit_amount,
        spent=0,
        remaining=budget.limit_amount,
        percent_used=0,
        over_budget=False,
    )


@router.delete("/{budget_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_budget(
    budget_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    budget = (
        db.query(Budget)
        .filter(Budget.id == budget_id, Budget.user_id == current_user.id)
        .first()
    )
    if not budget:
        raise HTTPException(status_code=404, detail="Budget not found")

    db.delete(budget)
    db.commit()
    return None
