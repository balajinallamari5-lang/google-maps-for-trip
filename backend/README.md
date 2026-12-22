# Google Maps AI — Python FastAPI + Google ADK + MCP Backend

This directory contains the **separately deployable** Python backend service (designed for Google Cloud Run).

It complements the live React + Express + Cloud SQL web application hosted in AI Studio without falsely claiming Python runs inside the Node.js runtime.

## Local Setup

```bash
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
pytest
uvicorn app.main:app --reload --port 8080
```

## Cloud Run Deployment

```bash
gcloud run deploy google-maps-ai-backend \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated
```

Configure `DATABASE_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `GOOGLE_MAPS_API_KEY`, and `CORS_ORIGINS` using Google Cloud Secret Manager / environment variables.
