"""
Answer generator for MemoryVault Voice.
Composes answers from retrieved passages based on query intent and language.
"""

from typing import List, Dict, Optional


def generate_answer(
    query: str,
    results: List[dict],
    history: List[dict],
    language: str,
    query_info: Dict[str, str],
) -> Dict:
    """
    Generate a formatted answer from search results.

    Returns dict with keys: answer, from_memory, sources
    """
    intent = query_info.get("intent", "explain")

    # No results
    if not results:
        no_result_messages = {
            "en": (
                "I couldn't find this information in your MemoryVault. "
                "Try rephrasing your question or searching with different keywords."
            ),
            "hi": (
                "यह जानकारी आपके MemoryVault में नहीं मिली। "
                "कृपया अलग शब्दों से खोजें।"
            ),
            "hinglish": (
                "Yeh information aapke MemoryVault mein nahi mili. "
                "Kuch aur keywords se search karo."
            ),
        }
        return {
            "answer": no_result_messages.get(language, no_result_messages["en"]),
            "from_memory": False,
            "sources": [],
        }

    # Build answer from top passages
    top = results[0]
    top_passage = top["passage"]
    top_title = top["document_title"]
    top_page = top["page"]
    top_section = top["section"]
    top_score = top["relevance_score"]

    answer_parts = []

    # Format based on intent
    if intent == "formula":
        answer_parts.append(_format_formula_answer(top, results, language))
    elif intent == "example":
        answer_parts.append(_format_example_answer(top, results, language))
    elif intent == "define":
        answer_parts.append(_format_define_answer(top, results, language))
    elif intent == "compare":
        answer_parts.append(_format_compare_answer(top, results, language))
    elif intent == "list":
        answer_parts.append(_format_list_answer(top, results, language))
    elif intent == "quiz":
        answer_parts.append(_format_quiz_answer(top, results, language))
    else:
        # explain (default)
        answer_parts.append(_format_explain_answer(top, results, language))

    # Add source attribution
    source_line = f"\n\n📖 Source: {top_title}, Page {top_page} — {top_section}"
    if len(results) > 1:
        other = results[1]
        source_line += f"\n📖 Also see: {other['document_title']}, Page {other['page']} — {other['section']}"

    answer_parts.append(source_line)

    answer = "\n".join(answer_parts)

    return {
        "answer": answer,
        "from_memory": True,
        "sources": results,
    }


def _format_explain_answer(
    top: dict, results: List[dict], language: str
) -> str:
    """Format an explanation-style answer."""
    passage = top["passage"]
    section = top["section"]

    # Extract key sentences (first ~3 sentences for conciseness)
    sentences = _split_sentences(passage)
    main_content = " ".join(sentences[:4])

    if language == "hinglish":
        return (
            f"**{section}** ke baare mein:\n\n"
            f"{main_content}\n\n"
            f"Yeh important concepts hain jo aapko samajhne chahiye."
        )
    elif language == "hi":
        return (
            f"**{section}** के बारे में:\n\n"
            f"{main_content}"
        )
    else:
        # Add key points from additional results
        answer = f"**{section}**\n\n{main_content}"
        if len(results) > 1 and results[1]["relevance_score"] > 0.1:
            extra = _split_sentences(results[1]["passage"])
            if extra:
                answer += f"\n\n**Related — {results[1]['section']}:** {extra[0]}"
        return answer


def _format_formula_answer(
    top: dict, results: List[dict], language: str
) -> str:
    """Highlight formulas from the passage."""
    passage = top["passage"]
    section = top["section"]

    if language == "hinglish":
        return (
            f"**{section}** ka formula:\n\n"
            f"{passage}\n\n"
            f"Yeh formulas yaad rakhna important hai!"
        )
    elif language == "hi":
        return (
            f"**{section}** का सूत्र:\n\n"
            f"{passage}"
        )
    else:
        return f"**Formulas — {section}**\n\n{passage}"


def _format_example_answer(
    top: dict, results: List[dict], language: str
) -> str:
    """Present examples from the passage."""
    passage = top["passage"]
    section = top["section"]

    if language == "hinglish":
        return (
            f"**{section}** ka example:\n\n"
            f"{passage}\n\n"
            f"Is example ko dhyan se dekho."
        )
    else:
        return f"**Example — {section}**\n\n{passage}"


def _format_define_answer(
    top: dict, results: List[dict], language: str
) -> str:
    """Provide a definition-style answer."""
    passage = top["passage"]
    section = top["section"]
    sentences = _split_sentences(passage)
    definition = " ".join(sentences[:2])

    if language == "hinglish":
        return f"**{section}** ki definition:\n\n{definition}"
    else:
        return f"**Definition — {section}**\n\n{definition}"


def _format_compare_answer(
    top: dict, results: List[dict], language: str
) -> str:
    """Format a comparison answer using multiple results."""
    parts = [f"**{top['section']}**\n\n{top['passage']}"]

    for r in results[1:3]:
        if r["relevance_score"] > 0.05:
            sentences = _split_sentences(r["passage"])
            parts.append(
                f"\n\n**{r['section']}**\n\n{' '.join(sentences[:3])}"
            )

    if language == "hinglish":
        return "Comparison:\n\n" + "\n".join(parts)
    else:
        return "**Comparison:**\n\n" + "\n".join(parts)


def _format_list_answer(
    top: dict, results: List[dict], language: str
) -> str:
    """Format a list-style answer."""
    passage = top["passage"]
    section = top["section"]

    if language == "hinglish":
        return f"**{section}** ke types/list:\n\n{passage}"
    else:
        return f"**{section}**\n\n{passage}"


def _format_quiz_answer(
    top: dict, results: List[dict], language: str
) -> str:
    """Generate 3 grounded practice questions from the retrieved passages."""
    section = top["section"]
    sentences = _split_sentences(top["passage"])
    q1_fact = sentences[0] if sentences else top["passage"][:140]
    q2_fact = sentences[1] if len(sentences) > 1 else (
        _split_sentences(results[1]["passage"])[0]
        if len(results) > 1 and _split_sentences(results[1]["passage"])
        else q1_fact
    )
    q3_section = results[1]["section"] if len(results) > 1 else section

    if language == "hinglish":
        return (
            f"**{section} — 3-Question Practice Quiz:**\n\n"
            f"1. **{section}** ka main concept ya principle kya hai? (Hint: {q1_fact[:90]}...)\n"
            f"2. Is topic mein kaunsa key relation ya formula use hota hai? (Check: {q2_fact[:90]}...)\n"
            f"3. **{q3_section}** ko ek practical example ke saath kaise apply karoge?"
        )
    elif language == "hi":
        return (
            f"**{section} — 3 प्रश्नों का अभ्यास क्विज़:**\n\n"
            f"1. **{section}** का मुख्य सिद्धांत क्या है?\n"
            f"2. इसमें उपयोग होने वाला मुख्य सूत्र या नियम कौन सा है?\n"
            f"3. **{q3_section}** को एक उदाहरण सहित समझाइए।"
        )
    else:
        return (
            f"**{section} — 3-Question Quick Quiz:**\n\n"
            f"1. What is the core principle behind **{section}**? (Hint: {q1_fact[:90]}...)\n"
            f"2. State the key formula or rule described here: {q2_fact[:90]}...\n"
            f"3. How would you apply **{q3_section}** in a numerical or real-world problem?"
        )


def _split_sentences(text: str) -> List[str]:
    """Split text into sentences (simple heuristic)."""
    import re
    # Split on period followed by space and capital letter, or end of string
    sentences = re.split(r'(?<=[.!?])\s+(?=[A-Z])', text)
    return [s.strip() for s in sentences if s.strip()]
