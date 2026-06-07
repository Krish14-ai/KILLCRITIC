# KILLCRITIC

AI-powered Host Intrusion Detection System (HIDS) scaffold.

This workspace contains an initial scaffold for the KILLCRITIC project: ML pipeline (TF-IDF + XGBoost), a minimal FastAPI inference service, and Docker assets.

Structure:
- `backend/` — FastAPI inference service
- `ml/` — data loader and training script
- `docker/` — Dockerfiles and docker-compose

Next steps:
- Train the model with `python ml/train.py`
- Start the API: `uvicorn backend.app.main:app --reload --port 8000`
