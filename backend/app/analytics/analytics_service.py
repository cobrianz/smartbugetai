"""
Spending analytics powered by pandas.

All functions take a list of Transaction ORM objects (already filtered to the
relevant user/month upstream) and return plain Python data structures that
are easy to serialize and to feed into the AI insights prompt.
"""

import datetime as dt
from typing import Optional

import pandas as pd


def _transactions_to_df(transactions) -> pd.DataFrame:
    if not transactions:
        return pd.DataFrame(
            columns=["id", "type", "description", "amount", "category", "date"]
        )
    rows = [
        {
            "id": t.id,
            "type": t.type.value if hasattr(t.type, "value") else t.type,
            "description": t.description,
            "amount": t.amount,
            "category": t.category,
            "date": t.date,
        }
        for t in transactions
    ]
    return pd.DataFrame(rows)


def month_summary(transactions, month: str) -> dict:
    """Compute total income, expenses, and spending by category for a month."""
    df = _transactions_to_df(transactions)

    if df.empty:
        return {
            "month": month,
            "total_income": 0.0,
            "total_expenses": 0.0,
            "spending_by_category": [],
        }

    df["month_str"] = df["date"].apply(lambda d: d.strftime("%Y-%m"))
    month_df = df[df["month_str"] == month]

    total_income = round(
        month_df.loc[month_df["type"] == "income", "amount"].sum(), 2
    )
    total_expenses = round(
        month_df.loc[month_df["type"] == "expense", "amount"].sum(), 2
    )

    category_group = (
        month_df[month_df["type"] == "expense"]
        .groupby("category")["amount"]
        .sum()
        .sort_values(ascending=False)
    )
    spending_by_category = [
        {"category": cat, "amount": round(float(amt), 2)}
        for cat, amt in category_group.items()
    ]

    return {
        "month": month,
        "total_income": float(total_income),
        "total_expenses": float(total_expenses),
        "spending_by_category": spending_by_category,
    }


def highest_spending_category(spending_by_category: list[dict]) -> Optional[str]:
    if not spending_by_category:
        return None
    return max(spending_by_category, key=lambda c: c["amount"])["category"]


def month_over_month_comparison(transactions, current_month: str) -> Optional[dict]:
    """Compare current month expenses to the previous month, if data exists."""
    df = _transactions_to_df(transactions)
    if df.empty:
        return None

    year, month = map(int, current_month.split("-"))
    first_of_month = dt.date(year, month, 1)
    prev_last_day = first_of_month - dt.timedelta(days=1)
    prev_month = prev_last_day.strftime("%Y-%m")

    df["month_str"] = df["date"].apply(lambda d: d.strftime("%Y-%m"))

    current_expenses = df[
        (df["month_str"] == current_month) & (df["type"] == "expense")
    ]["amount"].sum()
    prev_expenses = df[(df["month_str"] == prev_month) & (df["type"] == "expense")][
        "amount"
    ].sum()

    if prev_expenses == 0:
        return None

    change_percent = round(((current_expenses - prev_expenses) / prev_expenses) * 100, 1)
    return {
        "previous_month": prev_month,
        "previous_month_expenses": round(float(prev_expenses), 2),
        "current_month_expenses": round(float(current_expenses), 2),
        "change_percent": change_percent,
    }


def budget_utilization(budgets, spending_by_category: list[dict]) -> list[dict]:
    """Attach spent/remaining/percent_used/over_budget to each budget."""
    spend_map = {c["category"]: c["amount"] for c in spending_by_category}
    results = []
    for b in budgets:
        spent = spend_map.get(b.category, 0.0)
        remaining = round(b.limit_amount - spent, 2)
        percent_used = round((spent / b.limit_amount) * 100, 1) if b.limit_amount else 0
        results.append(
            {
                "id": b.id,
                "category": b.category,
                "month": b.month,
                "limit_amount": b.limit_amount,
                "spent": round(spent, 2),
                "remaining": remaining,
                "percent_used": percent_used,
                "over_budget": spent > b.limit_amount,
            }
        )
    return results
