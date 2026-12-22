"""Initial schema covering all 9 Google Maps AI PostgreSQL tables.

Revision ID: 0001_initial_schema
Revises:
Create Date: 2026-12-22
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = "0001_initial_schema"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("full_name", sa.String(120), nullable=False, server_default="Traveler"),
        sa.Column("home_city", sa.String(120), nullable=False, server_default=""),
        sa.Column("bio", sa.Text(), nullable=False, server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)

    op.create_table(
        "user_preferences",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), unique=True),
        sa.Column("preferred_currency", sa.String(5), server_default="INR"),
        sa.Column("default_budget", sa.Numeric(12, 2), server_default="15000"),
        sa.Column("interests", postgresql.JSONB(), server_default="[]"),
        sa.Column("transport_preference", sa.String(80), server_default="Car / Road Trip"),
        sa.Column("accommodation_preference", sa.String(80), server_default="Mid-range Hotel"),
        sa.Column("pace_preference", sa.String(40), server_default="Balanced"),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        "trips",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE")),
        sa.Column("title", sa.String(160), nullable=False),
        sa.Column("origin", sa.String(120), nullable=False),
        sa.Column("destination", sa.String(120), nullable=False),
        sa.Column("start_date", sa.String(20)),
        sa.Column("end_date", sa.String(20)),
        sa.Column("duration_days", sa.Integer(), server_default="3"),
        sa.Column("travelers_count", sa.Integer(), server_default="2"),
        sa.Column("budget", sa.Numeric(12, 2), server_default="10000"),
        sa.Column("currency", sa.String(5), server_default="INR"),
        sa.Column("interests", postgresql.JSONB(), server_default="[]"),
        sa.Column("status", sa.String(32), server_default="Planned"),
        sa.Column("category", sa.String(60), server_default="Road Trip"),
        sa.Column("summary", sa.Text(), server_default=""),
        sa.Column("tips", postgresql.JSONB(), server_default="[]"),
        sa.Column("budget_breakdown", postgresql.JSONB()),
        sa.Column("verification_source", sa.String(32), server_default="ai_suggestion"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_trips_user_id", "trips", ["user_id"])
    op.create_index("ix_trips_status", "trips", ["status"])

    op.create_table(
        "itinerary_days",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("trip_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("trips.id", ondelete="CASCADE")),
        sa.Column("day_number", sa.Integer(), nullable=False),
        sa.Column("date", sa.String(20)),
        sa.Column("theme", sa.String(200), server_default=""),
        sa.Column("notes", sa.Text(), server_default=""),
        sa.Column("estimated_cost", sa.Numeric(12, 2), server_default="0"),
        sa.UniqueConstraint("trip_id", "day_number", name="uq_trip_day"),
    )

    op.create_table(
        "itinerary_places",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("day_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("itinerary_days.id", ondelete="CASCADE")),
        sa.Column("visit_order", sa.Integer(), server_default="1"),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("category", sa.String(80), server_default="Attraction"),
        sa.Column("address", sa.String(300), server_default=""),
        sa.Column("description", sa.Text(), server_default=""),
        sa.Column("estimated_duration", sa.String(80), server_default="1.5 hours"),
        sa.Column("estimated_cost", sa.Numeric(12, 2), server_default="0"),
        sa.Column("expense_category", sa.String(40), server_default="activities"),
        sa.Column("latitude", sa.Float()),
        sa.Column("longitude", sa.Float()),
        sa.Column("google_place_id", sa.String(200)),
        sa.Column("verification_status", sa.String(32), server_default="ai_suggestion"),
    )

    op.create_table(
        "favorite_places",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE")),
        sa.Column("place_name", sa.String(200), nullable=False),
        sa.Column("google_place_id", sa.String(200)),
        sa.Column("category", sa.String(80), server_default="Destination"),
        sa.Column("address", sa.String(300), server_default=""),
        sa.Column("latitude", sa.Float()),
        sa.Column("longitude", sa.Float()),
        sa.Column("verification_status", sa.String(32), server_default="ai_suggestion"),
        sa.Column("notes", sa.Text(), server_default=""),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        "chat_conversations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE")),
        sa.Column("trip_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("trips.id", ondelete="SET NULL")),
        sa.Column("title", sa.String(120), server_default="New Travel Chat"),
        sa.Column("extracted_requirements", postgresql.JSONB()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        "chat_messages",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("conversation_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("chat_conversations.id", ondelete="CASCADE")),
        sa.Column("role", sa.String(20), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column("place_citations", postgresql.JSONB(), server_default="[]"),
        sa.Column("mode", sa.String(32), server_default="live_gemini"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        "saved_travel_plans",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE")),
        sa.Column("trip_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("trips.id", ondelete="SET NULL")),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("origin", sa.String(120), nullable=False),
        sa.Column("destination", sa.String(120), nullable=False),
        sa.Column("plan_snapshot", postgresql.JSONB(), nullable=False),
        sa.Column("source_mode", sa.String(32), server_default="ai_suggestion"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )


def downgrade() -> None:
    for table in (
        "saved_travel_plans",
        "chat_messages",
        "chat_conversations",
        "favorite_places",
        "itinerary_places",
        "itinerary_days",
        "trips",
        "user_preferences",
        "users",
    ):
        op.drop_table(table)
