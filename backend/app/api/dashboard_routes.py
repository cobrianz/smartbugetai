import datetime as dt

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Transaction, Budget, User
from app.schemas.schemas import DashboardStats
from app.services.auth_service import get_current_user
from app.analytics.analytics_service import month_summary, budget_utilization

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def get_dashboard_stats(
    month: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    month = month or dt.date.today().strftime("%Y-%m")

    transactions = db.query(Transaction).filter(Transaction.user_id == current_user.id).all()
    summary = month_summary(transactions, month)

    budgets = (
        db.query(Budget)
        .filter(Budget.user_id == current_user.id, Budget.month == month)
        .all()
    )
    utilization = budget_utilization(budgets, summary["spending_by_category"])
    total_budget = sum(b.limit_amount for b in budgets)
    total_spent = sum(u["spent"] for u in utilization)
    budget_utilization_percent = (
        round((total_spent / total_budget) * 100, 1) if total_budget else 0.0
    )

    recent = sorted(
        [t for t in transactions if t.date.strftime("%Y-%m") == month],
        key=lambda t: t.date,
        reverse=True,
    )[:10]

    savings = summary["total_income"] - summary["total_expenses"]
    remaining_budget = round(total_budget - total_spent, 2) if total_budget else 0.0

    return DashboardStats(
        month=month,
        total_income=summary["total_income"],
        total_expenses=summary["total_expenses"],
        remaining_budget=remaining_budget,
        savings=round(savings, 2),
        budget_utilization_percent=budget_utilization_percent,
        spending_by_category=summary["spending_by_category"],
        recent_transactions=recent,
    )
