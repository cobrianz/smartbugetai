import datetime as dt

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.models import Transaction, Budget, User
from app.schemas.schemas import InsightsOut
from app.services.auth_service import get_current_user
from app.analytics.analytics_service import month_summary, budget_utilization
from app.services.ai_insights_service import generate_insights

router = APIRouter(prefix="/api/insights", tags=["insights"])


@router.get("", response_model=InsightsOut)
def get_insights(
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

    snapshot = {
        "month": month,
        "total_income": summary["total_income"],
        "total_expenses": summary["total_expenses"],
        "spending_by_category": summary["spending_by_category"],
        "budgets": utilization,
    }

    result = generate_insights(snapshot)
    return InsightsOut(**result)
