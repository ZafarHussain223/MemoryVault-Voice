"""
Search engine module for MemoryVault Voice.
Uses TF-IDF vectorization (unigrams + bigrams, sublinear TF) and cosine similarity
for semantic search over preloaded educational documents.
"""

import os
import re
import json
import math
from collections import Counter
from typing import List, Dict, Optional


STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has",
    "he", "in", "is", "it", "its", "of", "on", "that", "the", "to", "was",
    "were", "will", "with", "or", "this", "which", "can", "all", "also",
    "into", "than", "then", "there", "these", "they", "their", "what",
    "when", "where", "who", "why", "how", "have", "had", "not", "but",
}


def _tokenize(text: str) -> List[str]:
    """Tokenize into lowercase unigrams and bigrams, filtering English stop words."""
    words = [
        w for w in re.findall(r"[a-zA-Z0-9\u0900-\u097F]+", text.lower())
        if w not in STOP_WORDS and len(w) > 1
    ]
    bigrams = [f"{words[i]} {words[i + 1]}" for i in range(len(words) - 1)]
    return words + bigrams


class DocumentStore:
    """Loads documents, builds a TF-IDF index, and performs search."""

    def __init__(self):
        self.documents: Dict[str, dict] = {}
        self.passages: List[dict] = []
        self.passage_vectors: List[Dict[str, float]] = []
        self.idf: Dict[str, float] = {}
        self.index_ready: bool = False

    def load_documents(self, docs_dir: str) -> int:
        """Load all .json document files from the given directory."""
        if not os.path.isdir(docs_dir):
            print(f"[DocumentStore] Documents directory not found: {docs_dir}")
            return 0

        count = 0
        for filename in sorted(os.listdir(docs_dir)):
            if not filename.endswith(".json"):
                continue
            filepath = os.path.join(docs_dir, filename)
            try:
                with open(filepath, "r", encoding="utf-8") as f:
                    doc = json.load(f)
                doc_id = doc.get("id", filename.replace(".json", ""))
                self.documents[doc_id] = doc
                count += 1
                print(f"[DocumentStore] Loaded: {doc.get('title', filename)}")
            except Exception as e:
                print(f"[DocumentStore] Error loading {filename}: {e}")

        return count

    def build_index(self):
        """Chunk documents into passages and build the TF-IDF index."""
        self.passages = []
        self.passage_vectors = []
        self.idf = {}

        passage_tokens: List[List[str]] = []

        for doc_id, doc in self.documents.items():
            title = doc.get("title", doc_id)
            subject = doc.get("subject", "")
            for page in doc.get("pages", []):
                content = page.get("content", "")
                if not content.strip():
                    continue
                section = page.get("section", "")
                self.passages.append({
                    "document_id": doc_id,
                    "document_title": title,
                    "subject": subject,
                    "page": page.get("page", 1),
                    "section": section,
                    "content": content,
                })
                passage_tokens.append(_tokenize(f"{section} {content}"))

        num_docs = len(passage_tokens)
        if num_docs == 0:
            print("[DocumentStore] No passages to index.")
            self.index_ready = True
            return

        # Document frequency
        df: Counter = Counter()
        for tokens in passage_tokens:
            for term in set(tokens):
                df[term] += 1

        self.idf = {
            term: math.log((1 + num_docs) / (1 + count)) + 1.0
            for term, count in df.items()
        }

        # L2-normalized sublinear TF-IDF vectors
        for tokens in passage_tokens:
            tf = Counter(tokens)
            vec = {
                term: (1.0 + math.log(freq)) * self.idf[term]
                for term, freq in tf.items()
                if term in self.idf
            }
            norm = math.sqrt(sum(v * v for v in vec.values())) or 1.0
            self.passage_vectors.append({t: v / norm for t, v in vec.items()})

        self.index_ready = True
        print(
            f"[DocumentStore] Index built: {len(self.passages)} passages, "
            f"{len(self.idf)} features"
        )

    def search(self, query: str, top_k: int = 5) -> List[dict]:
        """Search for passages relevant to the query using cosine similarity."""
        if not self.index_ready or not self.passage_vectors or not query.strip():
            return []

        tokens = _tokenize(query)
        if not tokens:
            return []

        tf = Counter(tokens)
        q_vec = {
            term: (1.0 + math.log(freq)) * self.idf[term]
            for term, freq in tf.items()
            if term in self.idf
        }
        if not q_vec:
            return []

        q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1.0
        q_vec = {t: v / q_norm for t, v in q_vec.items()}

        min_score = 0.03
        scored = []
        for idx, doc_vec in enumerate(self.passage_vectors):
            score = sum(w * doc_vec[t] for t, w in q_vec.items() if t in doc_vec)
            if score > min_score:
                scored.append((idx, float(score)))

        scored.sort(key=lambda x: x[1], reverse=True)

        results = []
        for idx, score in scored[:top_k]:
            passage = self.passages[idx]
            results.append({
                "document_id": passage["document_id"],
                "document_title": passage["document_title"],
                "page": passage["page"],
                "section": passage["section"],
                "passage": passage["content"],
                "relevance_score": round(score, 4),
            })

        return results

    def get_document(self, doc_id: str) -> Optional[dict]:
        """Return full document by ID."""
        doc = self.documents.get(doc_id)
        if doc is None:
            return None
        return {
            "id": doc.get("id", doc_id),
            "title": doc.get("title", ""),
            "subject": doc.get("subject", ""),
            "pages": doc.get("pages", []),
        }

    def list_documents(self) -> List[dict]:
        """Return summary list of all documents."""
        docs_list = []
        for doc_id, doc in self.documents.items():
            pages = doc.get("pages", [])
            topics = doc.get("topics", [])
            docs_list.append({
                "id": doc.get("id", doc_id),
                "title": doc.get("title", ""),
                "subject": doc.get("subject", ""),
                "pages": len(pages),
                "topics": topics,
            })
        return docs_list
