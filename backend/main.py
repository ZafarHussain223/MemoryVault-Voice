"""
FastAPI backend for MemoryVault Voice — Voice-First AI Second Brain.
"""

import os
from typing import Dict, List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from search_engine import DocumentStore
from language_utils import detect_language, extract_query_info, generate_suggestions
from answer_generator import generate_answer


app = FastAPI(title="MemoryVault Voice API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

store = DocumentStore()
conversation_history: Dict[str, List[dict]] = {}


class QueryRequest(BaseModel):
    text: str
    conversation_id: Optional[str] = None


@app.on_event("startup")
def startup_event():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    docs_dir = os.path.join(base_dir, "sample_docs")
    store.load_documents(docs_dir)
    store.build_index()


@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "documents_loaded": len(store.documents),
        "index_ready": store.index_ready,
    }


@app.get("/api/documents")
def list_documents():
    docs = store.list_documents()
    return {"documents": docs, "total": len(docs)}


@app.get("/api/documents/{doc_id}")
def get_document(doc_id: str):
    doc = store.get_document(doc_id)
    if doc is None:
        raise HTTPException(status_code=404, detail=f"Document '{doc_id}' not found")
    return doc


def _build_search_query(text: str, history: List[dict]) -> str:
    """Enrich short follow-up queries with context from previous turns."""
    if not history:
        return text

    words = text.strip().split()
    follow_up_markers = {
        "iska", "is", "it", "this", "that", "example", "formula",
        "detail", "quiz", "samjhao", "batao", "explain", "more",
        "derivation", "applications", "compare",
    }
    text_lower = text.lower()
    is_follow_up = len(words) <= 8 and any(m in text_lower for m in follow_up_markers)

    if is_follow_up:
        last_query = history[-1].get("query", "")
        last_topic = history[-1].get("topic", "")
        context_prefix = f"{last_topic} {last_query}".strip()
        if context_prefix:
            return f"{context_prefix} {text}"

    return text


@app.post("/api/query")
def query_memory(req: QueryRequest):
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Query text cannot be empty")

    conv_id = req.conversation_id or "default"
    history = conversation_history.get(conv_id, [])

    language = detect_language(text)
    query_info = extract_query_info(text)

    # Preserve topic from previous turn if current follow-up has no explicit topic
    if history and query_info.get("topic") in ("", "General"):
        prev_topic = history[-1].get("topic", "")
        prev_subject = history[-1].get("subject", "")
        if prev_topic and prev_topic != "General":
            query_info["topic"] = prev_topic
        if prev_subject and prev_subject != "General":
            query_info["subject"] = prev_subject

    search_query = _build_search_query(text, history)
    results = store.search(search_query, top_k=5)

    generated = generate_answer(
        query=text,
        results=results,
        history=history,
        language=language,
        query_info=query_info,
    )

    suggestions = generate_suggestions(query_info, language)

    # Store last 5 exchanges in conversation history
    history.append({
        "query": text,
        "answer": generated["answer"],
        "topic": query_info.get("topic", ""),
        "subject": query_info.get("subject", ""),
    })
    conversation_history[conv_id] = history[-5:]

    return {
        "answer": generated["answer"],
        "language": language,
        "sources": generated["sources"],
        "query_info": query_info,
        "suggestions": suggestions,
        "from_memory": generated["from_memory"],
    }


# Serve built React frontend when running in Docker (/app/static)
STATIC_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
if os.path.isdir(STATIC_DIR):
    assets_dir = os.path.join(STATIC_DIR, "assets")
    if os.path.isdir(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        candidate = os.path.join(STATIC_DIR, full_path)
        if full_path and os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(STATIC_DIR, "index.html"))
