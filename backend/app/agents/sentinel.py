from __future__ import annotations

import hashlib
import re
from datetime import date, timedelta


SOURCE_PATTERNS = {
    "RBI": r"\brbi\b|reserve bank|kyc|digital lending",
    "SEBI": r"\bsebi\b|stock broker|cyber resilience|securities",
    "IRDAI": r"\birdai\b|insurance|claims settlement",
    "MCA": r"\bmca\b|companies act|beneficial ownership|sbo",
    "Gazette": r"gazette|dpdp|digital personal data",
    "FATF": r"\bfatf\b|aml|pep|terror",
    "Basel": r"\bbasel\b|irrbb|capital adequacy",
    "Court": r"supreme court|high court|judgment|sarfaesi",
}


def detect_source(text: str, fallback: str | None = None) -> str:
    haystack = text.lower()
    for source, pattern in SOURCE_PATTERNS.items():
        if re.search(pattern, haystack):
            return source
    return fallback or "RBI"


def detect_urgency(text: str) -> str:
    haystack = text.lower()
    critical_terms = ["critical", "penalty", "breach", "cyber", "fraud", "kyc", "customer rights"]
    high_terms = ["shall", "must", "deadline", "amendment", "board", "reporting"]
    if any(term in haystack for term in critical_terms):
        return "Critical"
    if any(term in haystack for term in high_terms):
        return "High"
    return "Medium"


def extract_effective_date(text: str) -> str:
    iso = re.search(r"\b(20\d{2}-\d{2}-\d{2})\b", text)
    if iso:
        return iso.group(1)
    long_date = re.search(r"\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})\b", text, re.I)
    if long_date:
        day, month, year = long_date.groups()
        month_number = [
            "january", "february", "march", "april", "may", "june",
            "july", "august", "september", "october", "november", "december",
        ].index(month.lower()) + 1
        return date(int(year), month_number, int(day)).isoformat()
    return (date.today() + timedelta(days=45)).isoformat()


def summarize(text: str) -> str:
    cleaned = " ".join(text.split())
    if not cleaned:
        return "New regulatory document ingested for compliance interpretation."
    sentences = re.split(r"(?<=[.!?])\s+", cleaned)
    summary = " ".join(sentences[:2])
    return summary[:420] + ("..." if len(summary) > 420 else "")


def semantic_diff(text: str) -> str:
    haystack = text.lower()
    changes: list[str] = []
    if "6 hour" in haystack or "6-hour" in haystack or "six hour" in haystack:
        changes.append("Incident reporting window tightened to 6 hours.")
    if "10 year" in haystack or "10-year" in haystack or "ten year" in haystack:
        changes.append("Record retention extended to 10 years.")
    if "before execution" in haystack or "pre-disbursement" in haystack:
        changes.append("Borrower disclosure moved before agreement execution.")
    if "liveness" in haystack:
        changes.append("Digital KYC liveness verification introduced.")
    if "board" in haystack:
        changes.append("Board-level sign-off or reporting introduced.")
    return " ".join(changes) if changes else "New obligations detected; no prior-version clause diff supplied."


def ingest(payload: dict) -> dict:
    raw_text = payload.get("raw_text") or payload.get("text") or payload.get("content") or ""
    title = payload.get("title") or "Uploaded Regulatory Update"
    source = detect_source(f"{title} {raw_text}", payload.get("source"))
    detected = payload.get("detected_date") or date.today().isoformat()
    effective = payload.get("effective_date") or extract_effective_date(raw_text)
    document_hash = hashlib.sha256(raw_text.encode("utf-8")).hexdigest()
    prefix = source.upper().replace("GAZETTE", "GZT")
    doc_id = payload.get("id") or f"{prefix}-{detected[:4]}-{document_hash[:6].upper()}"
    return {
        "id": doc_id,
        "source": source,
        "title": title,
        "type": payload.get("type") or ("Judgment" if source == "Court" else "Circular"),
        "published_date": payload.get("published_date") or detected,
        "detected_date": detected,
        "effective_date": effective,
        "url": payload.get("url") or "",
        "document_hash": document_hash,
        "urgency": payload.get("urgency") or detect_urgency(raw_text),
        "status": "New Regulation Detected",
        "raw_text": raw_text,
        "summary": payload.get("summary") or summarize(raw_text),
        "diff": payload.get("diff") or semantic_diff(raw_text),
        "metadata": {
            "agent": "Sentinel",
            "source_confidence": 94,
            "watchlist": ["RBI", "SEBI", "IRDAI", "MCA", "Gazette", "FATF", "Basel", "Court"],
        },
    }
