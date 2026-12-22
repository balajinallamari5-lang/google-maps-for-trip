from decimal import Decimal, ROUND_HALF_UP
from pydantic import BaseModel, Field


class BudgetInput(BaseModel):
    total_budget: float = Field(ge=0)
    currency: str = "INR"
    transportation: float = Field(default=0, ge=0)
    accommodation: float = Field(default=0, ge=0)
    food: float = Field(default=0, ge=0)
    activities: float = Field(default=0, ge=0)
    other: float = Field(default=0, ge=0)


class BudgetResult(BaseModel):
    currency: str
    total_budget: float
    transportation: float
    accommodation: float
    food: float
    activities: float
    other: float
    total_estimated: float
    remaining_budget: float


def _money(value: float) -> Decimal:
    return Decimal(str(max(0.0, value))).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def calculate_budget(payload: BudgetInput) -> BudgetResult:
    """Deterministic Python budget calculator — never relies on LLM arithmetic."""
    budget = _money(payload.total_budget)
    transport = _money(payload.transportation)
    stay = _money(payload.accommodation)
    food = _money(payload.food)
    activities = _money(payload.activities)
    other = _money(payload.other)

    total_estimated = transport + stay + food + activities + other
    remaining = budget - total_estimated

    return BudgetResult(
        currency=payload.currency,
        total_budget=float(budget),
        transportation=float(transport),
        accommodation=float(stay),
        food=float(food),
        activities=float(activities),
        other=float(other),
        total_estimated=float(total_estimated),
        remaining_budget=float(remaining),
    )
