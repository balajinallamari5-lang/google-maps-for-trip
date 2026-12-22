from datetime import datetime
from typing import Any
from uuid import UUID
from pydantic import BaseModel, ConfigDict, EmailStr, Field


# --- Authentication ---
class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=1, max_length=120)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: UUID
    email: EmailStr
    full_name: str


# --- Users & Preferences ---
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    full_name: str
    avatar_url: str | None = None
    home_city: str = ""
    phone: str = ""
    bio: str = ""
    created_at: datetime | None = None
    updated_at: datetime | None = None


class UserProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=120)
    home_city: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, max_length=40)
    bio: str | None = Field(default=None, max_length=600)


class UserPreferencesSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    preferred_currency: str = Field(default="INR", min_length=3, max_length=5)
    default_budget: float = Field(default=15000, ge=0)
    interests: list[str] = Field(default_factory=list)
    transport_preference: str = "Car / Road Trip"
    accommodation_preference: str = "Mid-range Hotel"
    pace_preference: str = "Balanced"
    dietary_preference: str = "No Preference"


# --- Itinerary & Trips ---
class ItineraryPlaceIn(BaseModel):
    visit_order: int = Field(default=1, ge=1)
    name: str = Field(min_length=1, max_length=200)
    category: str = "Attraction"
    address: str = ""
    description: str = ""
    estimated_duration: str = "1.5 hours"
    estimated_cost: float = Field(default=0, ge=0)
    expense_category: str = Field(
        default="activities",
        pattern="^(transportation|accommodation|food|activities|other)$",
    )
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    google_place_id: str | None = None
    verification_status: str = Field(
        default="ai_suggestion",
        pattern="^(verified_maps|ai_suggestion|demo_sample|unverified)$",
    )


class ItineraryDayIn(BaseModel):
    day_number: int = Field(ge=1, le=30)
    date: str | None = None
    theme: str = ""
    notes: str = ""
    estimated_cost: float = Field(default=0, ge=0)
    places: list[ItineraryPlaceIn] = Field(default_factory=list)


class TripCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=160)
    origin: str = Field(min_length=1, max_length=120)
    destination: str = Field(min_length=1, max_length=120)
    start_date: str | None = None
    end_date: str | None = None
    duration_days: int = Field(default=3, ge=1, le=30)
    travelers_count: int = Field(default=2, ge=1, le=30)
    budget: float = Field(default=10000, ge=0)
    currency: str = Field(default="INR", min_length=3, max_length=5)
    interests: list[str] = Field(default_factory=list)
    transport_preference: str = "Car / Road Trip"
    accommodation_preference: str = "Mid-range Hotel"
    status: str = Field(
        default="Planned",
        pattern="^(Planned|Upcoming|Ongoing|Completed|Cancelled)$",
    )
    category: str = "Road Trip"
    summary: str = ""
    tips: list[str] = Field(default_factory=list)
    budget_breakdown: dict[str, Any] | None = None
    verification_source: str = Field(
        default="ai_suggestion",
        pattern="^(verified_maps|ai_suggestion|demo_sample|unverified)$",
    )
    days: list[ItineraryDayIn] = Field(default_factory=list)


class TripUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=160)
    origin: str | None = Field(default=None, min_length=1, max_length=120)
    destination: str | None = Field(default=None, min_length=1, max_length=120)
    start_date: str | None = None
    end_date: str | None = None
    duration_days: int | None = Field(default=None, ge=1, le=30)
    travelers_count: int | None = Field(default=None, ge=1, le=30)
    budget: float | None = Field(default=None, ge=0)
    currency: str | None = Field(default=None, min_length=3, max_length=5)
    interests: list[str] | None = None
    transport_preference: str | None = None
    accommodation_preference: str | None = None
    status: str | None = Field(
        default=None,
        pattern="^(Planned|Upcoming|Ongoing|Completed|Cancelled)$",
    )
    category: str | None = None
    summary: str | None = None
    tips: list[str] | None = None
    budget_breakdown: dict[str, Any] | None = None
    days: list[ItineraryDayIn] | None = None


class TripResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    title: str
    origin: str
    destination: str
    duration_days: int
    travelers_count: int
    budget: float
    currency: str
    interests: list[str]
    transport_preference: str = "Car / Road Trip"
    accommodation_preference: str = "Mid-range Hotel"
    status: str
    category: str
    summary: str
    tips: list[str]
    budget_breakdown: dict[str, Any] | None = None
    verification_source: str
    created_at: datetime | None = None
    updated_at: datetime | None = None


# --- AI & Conversations ---
class ChatRequest(BaseModel):
    conversation_id: UUID | None = None
    trip_id: UUID | None = None
    message: str = Field(min_length=1, max_length=2000)


class GenerateItineraryRequest(BaseModel):
    origin: str = Field(min_length=1, max_length=120)
    destination: str = Field(min_length=1, max_length=120)
    start_date: str | None = None
    duration_days: int = Field(default=3, ge=1, le=14)
    travelers_count: int = Field(default=2, ge=1, le=20)
    budget: float = Field(default=10000, ge=500)
    currency: str = "INR"
    interests: list[str] = Field(default_factory=list)
    transport_preference: str = "Car / Road Trip"
    accommodation_preference: str = "Mid-range Hotel"
    extra_notes: str | None = None
    save_trip: bool = False


class RefineItineraryRequest(BaseModel):
    trip_id: UUID
    instruction: str = Field(min_length=3, max_length=800)


# --- Favorites ---
class FavoriteCreateRequest(BaseModel):
    place_name: str = Field(min_length=1, max_length=200)
    google_place_id: str | None = None
    category: str = "Destination"
    address: str = ""
    description: str = ""
    image_url: str | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    rating: float | None = Field(default=None, ge=0, le=5)
    verification_status: str = Field(
        default="ai_suggestion",
        pattern="^(verified_maps|ai_suggestion|demo_sample|unverified)$",
    )
    notes: str = ""


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    place_name: str
    google_place_id: str | None = None
    category: str
    address: str
    description: str
    image_url: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    rating: float | None = None
    verification_status: str
    notes: str
    created_at: datetime | None = None


# --- Maps & Routes ---
class RouteRequest(BaseModel):
    origin: str = Field(min_length=2, max_length=200)
    destination: str = Field(min_length=2, max_length=200)
    travel_mode: str = Field(default="DRIVE", pattern="^(DRIVE|WALK)$")


# --- M1.1.2 & M1.1.3 Explicit Structured Travel & Itinerary Data Models ---
class CoordinatesSchema(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class BudgetSchema(BaseModel):
    transportation: float = Field(default=0, ge=0)
    accommodation: float = Field(default=0, ge=0)
    food: float = Field(default=0, ge=0)
    activities: float = Field(default=0, ge=0)
    other_expenses: float = Field(default=0, ge=0)
    total_estimated_cost: float = Field(default=0, ge=0)
    remaining_budget: float = 0.0
    currency: str = Field(default="INR", min_length=3, max_length=5)


class TravelRequestModel(BaseModel):
    origin: str = Field(min_length=1, max_length=120)
    destination: str = Field(min_length=1, max_length=120)
    start_date: str | None = None
    end_date: str | None = None
    trip_duration_days: int = Field(default=3, ge=1, le=30)
    number_of_travelers: int = Field(default=2, ge=1, le=30)
    total_budget: float = Field(default=10000, ge=0)
    currency: str = Field(default="INR", min_length=3, max_length=5)
    travel_mode: str = "Car / Road Trip"
    accommodation_preference: str = "Mid-range Hotel"
    food_preference: str = "No Preference"
    travel_interests: list[str] = Field(default_factory=list)
    special_requirements: str | None = None


class StructuredTripModel(BaseModel):
    trip_id: UUID | None = None
    user_id: UUID | None = None
    trip_name: str
    origin: str
    destination: str
    start_date: str | None = None
    end_date: str | None = None
    duration_days: int = Field(ge=1, le=30)
    number_of_travelers: int = Field(ge=1, le=30)
    budget: float = Field(ge=0)
    currency: str = "INR"
    travel_preferences: list[str] = Field(default_factory=list)
    days: list[ItineraryDayIn] = Field(default_factory=list)
    budget_summary: BudgetSchema = Field(default_factory=BudgetSchema)

