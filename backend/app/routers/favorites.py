from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models import FavoritePlace, User
from app.routers.deps import get_current_user
from app.schemas import FavoriteCreateRequest, FavoriteResponse

router = APIRouter(prefix="/api/v1/favorites", tags=["Favorites"])


@router.post("", response_model=FavoriteResponse, status_code=status.HTTP_201_CREATED)
async def create_favorite(
    payload: FavoriteCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    fav = FavoritePlace(
        user_id=current_user.id,
        place_name=payload.place_name,
        google_place_id=payload.google_place_id,
        category=payload.category,
        address=payload.address,
        latitude=payload.latitude,
        longitude=payload.longitude,
        verification_status=payload.verification_status,
        notes=payload.notes,
    )
    db.add(fav)
    await db.commit()
    await db.refresh(fav)
    return fav


@router.get("", response_model=list[FavoriteResponse])
async def list_favorites(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(FavoritePlace)
        .where(FavoritePlace.user_id == current_user.id)
        .order_by(FavoritePlace.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.scalars().all())


@router.delete("/{favorite_id}")
async def delete_favorite(
    favorite_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(FavoritePlace).where(
            FavoritePlace.id == favorite_id,
            FavoritePlace.user_id == current_user.id,
        )
    )
    fav = result.scalar_one_or_none()
    if fav is None:
        raise HTTPException(status_code=404, detail="Favorite not found.")

    await db.delete(fav)
    await db.commit()
    return {"deleted": True, "favorite_id": str(favorite_id)}
