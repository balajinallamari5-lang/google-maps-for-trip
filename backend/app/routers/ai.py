from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.agents.agent_runner import run_travel_agent
from app.agents.itinerary_generator import generate_itinerary
from app.agents.itinerary_refiner import refine_itinerary_draft
from app.agents.travel_agent import build_agent_definition
from app.database import get_db
from app.models import ChatConversation, ChatMessage, User
from app.routers.deps import get_current_user
from app.schemas import ChatRequest, GenerateItineraryRequest, RefineItineraryRequest
from app.services import get_owned_trip

router = APIRouter(prefix="/api/v1/ai", tags=["AI Travel Assistant"])


@router.get("/agent-info")
async def agent_info():
    return build_agent_definition()


@router.post("/chat")
async def chat(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    conv: ChatConversation | None = None
    if payload.conversation_id is not None:
        result = await db.execute(
            select(ChatConversation).where(
                ChatConversation.id == payload.conversation_id,
                ChatConversation.user_id == current_user.id,
            )
        )
        conv = result.scalar_one_or_none()
        if conv is None:
            raise HTTPException(status_code=404, detail="Conversation not found.")
    else:
        conv = ChatConversation(
            user_id=current_user.id,
            trip_id=payload.trip_id,
            title=payload.message[:64],
        )
        db.add(conv)
        await db.flush()

    db.add(ChatMessage(conversation_id=conv.id, role="user", content=payload.message))
    agent_reply = await run_travel_agent(payload.message)
    conv.extracted_requirements = agent_reply.get("extracted_requirements")

    db.add(
        ChatMessage(
            conversation_id=conv.id,
            role="assistant",
            content=agent_reply["reply"],
            place_citations=agent_reply.get("place_citations", []),
            mode=agent_reply.get("mode", "demo_mode"),
        )
    )
    await db.commit()

    return {"conversation_id": str(conv.id), **agent_reply}


@router.post("/generate-itinerary")
async def create_itinerary(
    payload: GenerateItineraryRequest,
    current_user: User = Depends(get_current_user),
):
    _ = current_user
    return await generate_itinerary(payload)


@router.post("/refine-itinerary")
async def refine_itinerary(
    payload: RefineItineraryRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    trip = await get_owned_trip(db, current_user.id, payload.trip_id)
    if trip is None:
        raise HTTPException(status_code=404, detail="Trip not found.")

    trip_snapshot = {
        "id": str(trip.id),
        "title": trip.title,
        "origin": trip.origin,
        "destination": trip.destination,
        "duration_days": trip.duration_days,
        "budget": float(trip.budget),
        "currency": trip.currency,
        "interests": trip.interests,
    }
    return refine_itinerary_draft(trip_snapshot, payload.instruction)


@router.get("/conversations")
async def list_conversations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatConversation)
        .where(ChatConversation.user_id == current_user.id)
        .order_by(ChatConversation.updated_at.desc())
    )
    convs = result.scalars().all()
    return [
        {
            "id": str(c.id),
            "title": c.title,
            "trip_id": str(c.trip_id) if c.trip_id else None,
            "extracted_requirements": c.extracted_requirements,
            "created_at": c.created_at,
        }
        for c in convs
    ]


@router.get("/conversations/{conversation_id}")
async def get_conversation(
    conversation_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatConversation).where(
            ChatConversation.id == conversation_id,
            ChatConversation.user_id == current_user.id,
        )
    )
    conv = result.scalar_one_or_none()
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    msg_result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.conversation_id == conv.id)
        .order_by(ChatMessage.created_at.asc())
    )
    messages = [
        {
            "id": str(m.id),
            "role": m.role,
            "content": m.content,
            "place_citations": m.place_citations,
            "mode": m.mode,
            "created_at": m.created_at,
        }
        for m in msg_result.scalars().all()
    ]
    return {"id": str(conv.id), "title": conv.title, "messages": messages}
