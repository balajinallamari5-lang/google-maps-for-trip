from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Environment configuration for the separately deployable FastAPI service."""

    app_name: str = "Google Maps AI Backend"
    environment: str = "development"
    cors_origins: str = "http://localhost:3000"

    # PostgreSQL (set via environment / Secret Manager in Cloud Run)
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/google_maps_ai"

    # Security (always override JWT_SECRET in production)
    jwt_secret: str = "CHANGE_ME_IN_PRODUCTION"
    jwt_algorithm: str = "HS256"
    jwt_exp_minutes: int = 120

    # Google Gemini & Google Maps Grounding Lite MCP
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    google_maps_api_key: str = ""
    maps_mcp_endpoint: str = "https://mapstools.googleapis.com/mcp"

    model_config = SettingsConfigDict(env_file=".env", case_sensitive=False, extra="ignore")


settings = Settings()
