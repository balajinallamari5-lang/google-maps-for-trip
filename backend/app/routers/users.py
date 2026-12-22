from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models import User
from app.routers.deps import get_current_user
from app.schemas import UserPreferencesSchema, UserProfileResponse, UserProfileUpdate
from app.services import get_or_create_preferences

router = APIRouter(prefix="/api/v1/users", tags=["Users"])


@router.get("/profile", response_model=UserProfileResponse)
async def get_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/profile", response_model=UserProfileResponse)
async def update_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    allowed_user = {"full_name", "home_city", "bio"}
    for field, value in payload.model_dump(exclude_unset=True).items():
        if field in allowed_user:
            setattr(current_user, field, value)
    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.get("/preferences", response_model=UserPreferencesSchema)
async def get_preferences(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await get_or_create_preferences(db, current_user.id)


@router.put("/preferences", response_model=UserPreferencesSchema)
async def update_preferences(
    payload: UserPreferencesSchema,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    prefs = await get_or_create_preferences(db, current_user.id)
    allowed_prefs = {
        "preferred_currency",
        "default_budget",
        "interests",
        "transport_preference",
        "accommodation_preference",
        "pace_preference",
    }
    for field, value in payload.model_dump().items():
        if field in allowed_prefs:
            setattr(prefs, field, value)
    await db.commit()
    await db.refresh(prefs)
    return prefs
