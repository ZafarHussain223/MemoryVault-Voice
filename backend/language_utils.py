"""
Language utilities for MemoryVault Voice.
Handles language detection (English/Hindi/Hinglish), query info extraction,
and suggestion generation in the appropriate language.
"""

import re
from typing import Dict, List


# Hindi/Hinglish particles and common words
HINDI_PARTICLES = {
    "kya", "hai", "mein", "ka", "ki", "ke", "karo", "samjhao", "batao",
    "wala", "karna", "hota", "nahi", "aur", "bhi", "iska", "ye", "yeh",
    "wo", "woh", "kaise", "kyun", "kaun", "kab", "kahan", "kitna", "kitne",
    "kitni", "se", "ko", "ne", "par", "pe", "mujhe", "hum", "tum", "aap",
    "ek", "do", "teen", "haan", "na", "mat", "accha", "theek", "sab",
    "bahut", "zyada", "kam", "pehle", "baad", "abhi", "phir", "sirf",
    "dono", "saare", "sakte", "sakta", "sakti", "chahiye", "likho",
    "padho", "dekho", "bolo", "suno", "jao", "aao", "kuch", "koi",
    "yahan", "wahan", "upar", "niche", "andar", "bahar",
}

# English-only common words to help distinguish pure English
ENGLISH_MARKERS = {
    "the", "is", "are", "was", "were", "what", "how", "why", "when",
    "where", "which", "who", "explain", "define", "describe", "give",
    "find", "calculate", "solve", "prove", "show", "list", "compare",
    "difference", "between", "example", "formula",
}

# Subject keyword mapping
SUBJECT_KEYWORDS = {
    "Electrical Engineering": [
        "transformer", "kirchhoff", "ohm", "circuit", "voltage", "current",
        "resistance", "capacitor", "inductor", "impedance", "phasor",
        "resonance", "power factor", "kcl", "kvl", "rlc", "ac", "dc",
        "faraday", "emf", "winding", "flux", "reactance", "admittance",
        "conductance", "series", "parallel", "node", "mesh", "loop",
        "diode", "transistor", "amplifier", "motor", "generator",
        "electrical", "eddy", "hysteresis", "lamination", "core",
        "efficiency", "turns ratio", "step-up", "step-down",
    ],
    "Programming": [
        "array", "function", "loop", "pointer", "variable", "string",
        "recursion", "sorting", "bubble sort", "algorithm", "data type",
        "if else", "while", "for loop", "class", "object", "python",
        "code", "program", "compile", "debug", "syntax", "int", "float",
        "char", "return", "scope", "parameter", "argument", "stack",
        "linked list", "binary", "search", "index", "iteration",
        "conditional", "operator", "expression", "assignment", "boolean",
        "programming", "c language", "switch", "case", "break",
    ],
    "Mathematics": [
        "integral", "matrix", "derivative", "differentiation", "calculus",
        "limit", "continuity", "equation", "differential", "determinant",
        "inverse", "eigenvalue", "vector", "linear algebra", "integration",
        "substitution", "by parts", "chain rule", "product rule",
        "quotient rule", "power rule", "sin", "cos", "tan", "log",
        "exponential", "maxima", "minima", "convergence", "series",
        "taylor", "fourier", "laplace", "theorem", "proof", "mathematics",
        "cramer", "cofactor", "transpose", "symmetric",
    ],
}

# Intent keywords
INTENT_KEYWORDS = {
    "explain": ["explain", "samjhao", "batao", "describe", "kya hai", "what is", "kaise", "how does"],
    "formula": ["formula", "equation", "expression", "sutra", "derivation", "derive"],
    "example": ["example", "udaharan", "numerical", "solve", "calculate", "problem", "question"],
    "quiz": ["quiz", "test", "practice", "mcq", "question", "exercise"],
    "define": ["define", "definition", "meaning", "matlab", "paribhasha"],
    "compare": ["compare", "difference", "versus", "vs", "tulna", "fark", "distinction"],
    "list": ["list", "types", "enumerate", "classification", "categories", "naam batao"],
}

# Hinglish suggestions
HINGLISH_SUGGESTIONS = [
    "Example se samjhao",
    "Iska formula kya hai?",
    "Aur detail mein batao",
    "Ek numerical solve karo",
    "Related topics kya hain?",
    "Isko compare karo",
    "Simple words mein samjhao",
    "Derivation batao",
]

# Hindi suggestions
HINDI_SUGGESTIONS = [
    "उदाहरण से समझाइए",
    "इसका सूत्र बताइए",
    "और विस्तार से बताइए",
    "एक प्रश्न हल कीजिए",
    "संबंधित विषय बताइए",
]

# English suggestions
ENGLISH_SUGGESTIONS = [
    "Can you explain with an example?",
    "What is the formula for this?",
    "Tell me more in detail",
    "Solve a numerical problem",
    "What are related topics?",
    "Compare this with similar concepts",
    "Explain in simpler terms",
    "Show the derivation",
]


def detect_language(text: str) -> str:
    """
    Detect language of the input text.
    Returns 'en', 'hi', or 'hinglish'.
    """
    if not text or not text.strip():
        return "en"

    words = re.findall(r'[a-zA-Z\u0900-\u097F]+', text.lower())
    if not words:
        return "en"

    # Check for Devanagari script (Hindi)
    devanagari_count = sum(1 for w in words if re.search(r'[\u0900-\u097F]', w))
    latin_count = sum(1 for w in words if re.search(r'[a-zA-Z]', w))

    # Pure Devanagari
    if devanagari_count > 0 and latin_count == 0:
        return "hi"

    # Mixed Devanagari and Latin
    if devanagari_count > 0 and latin_count > 0:
        return "hinglish"

    # All Latin — check for Hinglish (romanized Hindi)
    latin_words = [w for w in words if re.search(r'[a-zA-Z]', w)]
    hindi_matches = sum(1 for w in latin_words if w in HINDI_PARTICLES)

    if len(latin_words) > 0:
        hindi_ratio = hindi_matches / len(latin_words)
        # If significant Hindi particles are present, it's Hinglish
        if hindi_matches >= 2 or (hindi_ratio >= 0.25 and hindi_matches >= 1):
            return "hinglish"

    # Try langdetect as fallback
    try:
        from langdetect import detect
        lang = detect(text)
        if lang == "hi":
            return "hi"
    except Exception:
        pass

    return "en"


def extract_query_info(text: str) -> Dict[str, str]:
    """
    Extract structured info from the query:
    subject, topic, intent.
    """
    text_lower = text.lower()

    # Detect subject
    subject = "General"
    best_score = 0
    for subj, keywords in SUBJECT_KEYWORDS.items():
        score = sum(1 for kw in keywords if kw in text_lower)
        if score > best_score:
            best_score = score
            subject = subj

    # Detect topic (most specific keyword found)
    topic = ""
    for subj, keywords in SUBJECT_KEYWORDS.items():
        for kw in sorted(keywords, key=len, reverse=True):
            if kw in text_lower:
                topic = kw.title()
                break
        if topic:
            break

    # Detect intent
    intent = "explain"  # default
    best_intent_score = 0
    for intent_name, intent_kws in INTENT_KEYWORDS.items():
        score = sum(1 for kw in intent_kws if kw in text_lower)
        if score > best_intent_score:
            best_intent_score = score
            intent = intent_name

    language = detect_language(text)

    return {
        "original": text,
        "language": language,
        "subject": subject,
        "topic": topic if topic else "General",
        "intent": intent,
    }


def generate_suggestions(
    query_info: Dict[str, str], language: str
) -> List[str]:
    """
    Generate context-aware follow-up suggestions in the matching language.
    """
    topic = query_info.get("topic", "")
    subject = query_info.get("subject", "")
    intent = query_info.get("intent", "explain")

    if language == "hinglish":
        base = list(HINGLISH_SUGGESTIONS)
    elif language == "hi":
        base = list(HINDI_SUGGESTIONS)
    else:
        base = list(ENGLISH_SUGGESTIONS)

    # Filter out suggestions that match the current intent
    suggestions = []
    for s in base:
        s_lower = s.lower()
        # Skip if it matches the current intent too closely
        if intent == "example" and "example" in s_lower:
            continue
        if intent == "formula" and "formula" in s_lower:
            continue
        suggestions.append(s)

    # Add topic-specific suggestions
    if topic and language == "en":
        suggestions.insert(0, f"What are the applications of {topic}?")
    elif topic and language == "hinglish":
        suggestions.insert(0, f"{topic} ke applications kya hain?")

    return suggestions[:3]
