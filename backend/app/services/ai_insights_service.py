"""
AI Insights generation.

Sends only a small, summarized snapshot of the user's finances to the model
(never raw transaction rows) and asks for a structured JSON response. If no
OpenAI API key is configured, or the call fails for any reason, a clear
rule-based fallback is returned instead so the rest of the app keeps working.
"""

import os
import json
import logging

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are a personal budgeting assistant inside the SmartBudget AI app.
You give short, plain-language, encouraging feedback based on a summary of a user's
monthly income, expenses, and category spending versus their budgets.

Rules:
- Do NOT give investment advice, loan approval decisions, tax advice, or financial guarantees.
- Keep the tone supportive and practical, never judgmental.
- Base every statement only on the numbers provided.
- Respond ONLY with a JSON object, no other text, matching exactly this shape:
{
  "summary": "2-3 sentence plain-language spending summary",
  "main_pattern": "1 sentence describing the dominant spending pattern",
  "savings_suggestions": ["suggestion 1", "suggestion 2"],
  "categories_needing_attention": ["category names that are over or near budget"]
}
"""


def _fallback_insights(snapshot: dict) -> dict:
    """Simple rule-based insights used when the AI service is unavailable."""
    categories = snapshot.get("spending_by_category", [])
    budgets = snapshot.get("budgets", [])

    over_budget = [b["category"] for b in budgets if b.get("over_budget")]
    top_category = categories[0]["category"] if categories else None

    total_income = snapshot.get("total_income", 0)
    total_expenses = snapshot.get("total_expenses", 0)
    savings = total_income - total_expenses

    if total_income == 0 and total_expenses == 0:
        summary = "Add some transactions and a monthly budget to start seeing insights here."
    else:
        summary = (
            f"This month you earned ${total_income:,.2f} and spent ${total_expenses:,.2f}, "
            f"leaving you with ${savings:,.2f}."
        )

    main_pattern = (
        f"Your largest spending category is {top_category}."
        if top_category
        else "Not enough data yet to identify a spending pattern."
    )

    suggestions = []
    if over_budget:
        suggestions.append(
            f"Consider reducing spending in {', '.join(over_budget)} to get back within budget."
        )
    if savings < 0:
        suggestions.append("Expenses exceeded income this month — review discretionary categories first.")
    if not suggestions:
        suggestions.append("Keep tracking your transactions consistently to build a clearer picture over time.")

    return {
        "summary": summary,
        "main_pattern": main_pattern,
        "savings_suggestions": suggestions,
        "categories_needing_attention": over_budget,
        "ai_available": False,
    }


def generate_insights(snapshot: dict) -> dict:
    """
    snapshot: a small dict with total_income, total_expenses, spending_by_category,
    and budgets (each with category, limit_amount, spent, over_budget).
    """
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        logger.info("OPENAI_API_KEY not set — using fallback insights.")
        return _fallback_insights(snapshot)

    try:
        from openai import OpenAI

        client = OpenAI(api_key=api_key)
        response = client.chat.completions.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": json.dumps(snapshot)},
            ],
            temperature=0.4,
            max_tokens=500,
        )
        content = response.choices[0].message.content.strip()
        content = content.removeprefix("```json").removeprefix("```").removesuffix("```").strip()
        parsed = json.loads(content)
        parsed["ai_available"] = True
        return parsed
    except Exception as exc:  # noqa: BLE001 — any failure should fall back, not crash
        logger.warning("OpenAI insight generation failed, using fallback: %s", exc)
        return _fallback_insights(snapshot)
