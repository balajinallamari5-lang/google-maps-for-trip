from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.models import ItineraryDay, ItineraryPlace, Trip, User
from app.routers.deps import get_current_user
from app.schemas import TripCreateRequest, TripResponse, TripUpdateRequest
from app.services import get_owned_trip

router = APIRouter(prefix="/api/v1/trips", tags=["Trips"])


@router.post("", response_model=TripResponse, status_code=status.HTTP_201_CREATED)
async def create_trip(
    payload: TripCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    trip = Trip(
        user_id=current_user.id,
        title=payload.title,
        origin=payload.origin,
        destination=payload.destination,
        start_date=payload.start_date,
        end_date=payload.end_date,
        duration_days=payload.duration_days,
        travelers_count=payload.travelers_count,
        budget=payload.budget,
        currency=payload.currency,
        interests=payload.interests,
        status=payload.status,
        category=payload.category,
        summary=payload.summary,
        tips=payload.tips,
        budget_breakdown=payload.budget_breakdown,
        verification_source=payload.verification_source,
    )
    db.add(trip)
    await db.flush()

    for day_in in payload.days:
        day = ItineraryDay(
            trip_id=trip.id,
            day_number=day_in.day_number,
            date=day_in.date,
            theme=day_in.theme,
            notes=day_in.notes,
            estimated_cost=day_in.estimated_cost,
        )
        db.add(day)
        await db.flush()
        for place_in in day_in.places:
            db.add(ItineraryPlace(day_id=day.id, **place_in.model_dump()))

    await db.commit()
    await db.refresh(trip)
    return trip


@router.get("", response_model=list[TripResponse])
async def list_trips(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Trip)
        .where(Trip.user_id == current_user.id)
        .order_by(Trip.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.scalars().all())


@router.get("/{trip_id}", response_model=TripResponse)
async def get_trip(
    trip_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    trip = await get_owned_trip(db, current_user.id, trip_id)
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found.")
    return trip


@router.put("/{trip_id}", response_model=TripResponse)
async def update_trip(
    trip_id: UUID,
    payload: TripUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    trip = await get_owned_trip(db, current_user.id, trip_id)
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found.")

    update_data = payload.model_dump(
        exclude_unset=True,
        exclude={"days", "transport_preference", "accommodation_preference"},
    )
    for field, value in update_data.items():
        setattr(trip, field, value)

    await db.commit()
    await db.refresh(trip)
    return trip


@router.delete("/{trip_id}")
async def delete_trip(
    trip_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    trip = await get_owned_trip(db, current_user.id, trip_id)
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found.")

    await db.delete(trip)
    await db.commit()
    return {"deleted": True, "trip_id": str(trip_id)}


@router.post("/{trip_id}/duplicate", response_model=TripResponse, status_code=status.HTTP_201_CREATED)
async def duplicate_trip(
    trip_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    source = await get_owned_trip(db, current_user.id, trip_id)
    if source is None:
        raise HTTPException(status_code=404, detail="Trip not found.")

    copy_trip = Trip(
        user_id=current_user.id,
        title=f"{source.title} (Copy)"[:160],
        origin=source.origin,
        destination=source.destination,
        start_date=source.start_date,
        end_date=source.end_date,
        duration_days=source.duration_days,
        travelers_count=source.travelers_count,
        budget=source.budget,
        currency=source.currency,
        interests=list(source.interests or []),
        status="Planned",
        category=source.category,
        summary=source.summary,
        tips=list(source.tips or []),
        budget_breakdown=dict(source.budget_breakdown) if source.budget_breakdown else None,
        verification_source=source.verification_source,
    )
    db.add(copy_trip)
    await db.flush()

    day_result = await db.execute(
        select(ItineraryDay).where(ItineraryDay.trip_id == source.id).order_by(ItineraryDay.day_number.asc())
    )
    for src_day in day_result.scalars().all():
        new_day = ItineraryDay(
            trip_id=copy_trip.id,
            day_number=src_day.day_number,
            date=src_day.date,
            theme=src_day.theme,
            notes=src_day.notes,
            estimated_cost=src_day.estimated_cost,
        )
        db.add(new_day)
        await db.flush()
        place_result = await db.execute(
            select(ItineraryPlace).where(ItineraryPlace.day_id == src_day.id).order_by(ItineraryPlace.visit_order.asc())
        )
        for src_place in place_result.scalars().all():
            db.add(
                ItineraryPlace(
                    day_id=new_day.id,
                    visit_order=src_place.visit_order,
                    name=src_place.name,
                    category=src_place.category,
                    address=src_place.address,
                    description=src_place.description,
                    estimated_duration=src_place.estimated_duration,
                    estimated_cost=src_place.estimated_cost,
                    expense_category=src_place.expense_category,
                    latitude=src_place.latitude,
                    longitude=src_place.longitude,
                    google_place_id=src_place.google_place_id,
                    verification_status=src_place.verification_status,
                )
            )

    await db.commit()
    await db.refresh(copy_trip)
    return copy_trip
