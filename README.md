# MemoryVault Voice

A voice-first study assistant for Indian college students. Ask a question about the included study packs and get an answer grounded in retrieved passages, with document, page and section references.

## Run with Docker

Prerequisite: Docker Desktop or Docker Engine with Compose. From this folder run:

```bash
docker compose up --build
```

Open http://localhost:3000. The app loads sample documents on startup and needs no `.env` file or API key. Stop with `Ctrl+C`; remove the container with `docker compose down`.

## Features in this demo

- Browser speech recognition and speech playback, with transcript confirmation and a text fallback. Speech recognition availability depends on browser support and network access. Use a current Chrome or Edge browser and allow microphone access.
- English, Hindi and Hinglish query handling, plus context-aware follow-ups.
- Local TF-IDF passage retrieval with document, page and section citations.
- Source viewer and sample study packs for Electrical Engineering Units 1–3, Programming and Mathematics.
- No external LLM is wired into this build. Answers are composed from retrieved sample passages; missing information gets a not-found response.

## Local development

Backend (Python 3.11+):

```bash
cd backend
python -m venv .venv
# activate the environment, then:
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

Frontend (Node 22+), in another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to the backend at `http://localhost:8000`.

## Configuration

`PORT` and `HOST` are optional server settings. The defaults are `3000` and `0.0.0.0`; see `.env.example`. Compose sets these values directly. No secret keys are required.

## Health check

`GET /api/health` reports service status, loaded sample document count and index readiness.

## Scope

This hackathon demo searches the bundled JSON study packs. It does not yet ingest user PDFs or use vector databases, cloud LLMs or cloud transcription. Browser speech services may send audio to a browser vendor's service; review the browser's current speech privacy behavior before using sensitive recordings.

