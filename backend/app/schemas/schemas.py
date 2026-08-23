import datetime as dt
from typing import Optional, Literal
from pydantic import BaseModel, EmailStr, Field, field_validator


# ---------- Auth ----------

class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Transactions ----------

class TransactionCreate(BaseModel):
    type: Literal["income", "expense"]
    description: str = Field(min_length=1, max_length=200)
    amount: float
    category: str
    date: dt.date

    @field_validator("amount")
    @classmethod
    def amount_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError("Amount must be greater than zero")
        return round(v, 2)


class TransactionOut(BaseModel):
    id: str
    type: str
    description: str
    amount: float
    category: str
    date: dt.date

    class Config:
        from_attributes = True


# ---------- Budgets ----------

class BudgetCreate(BaseModel):
    category: str
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    limit_amount: float

    @field_validator("limit_amount")
    @classmethod
    def limit_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError("Budget limit must be greater than zero")
        return round(v, 2)


class BudgetOut(BaseModel):
    id: str
    category: str
    month: str
    limit_amount: float
    spent: Optional[float] = 0
    remaining: Optional[float] = 0
    percent_used: Optional[float] = 0
    over_budget: Optional[bool] = False

    class Config:
        from_attributes = True


# ---------- Dashboard / Analytics ----------

class CategorySpend(BaseModel):
    category: str
    amount: float


class DashboardStats(BaseModel):
    month: str
    total_income: float
    total_expenses: float
    remaining_budget: float
    savings: float
    budget_utilization_percent: float
    spending_by_category: list[CategorySpend]
    recent_transactions: list[TransactionOut]


# ---------- AI Insights ----------

class InsightsOut(BaseModel):
    summary: str
    main_pattern: str
    savings_suggestions: list[str]
    categories_needing_attention: list[str]
    ai_available: bool
