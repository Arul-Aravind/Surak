from __future__ import annotations


def detect_conflicts(regulation: dict, maps: list[dict]) -> list[dict]:
    text = f"{regulation.get('title', '')} {regulation.get('raw_text', '')}".lower()
    conflicts: list[dict] = []
    suffix = regulation["id"].split("-")[-1]

    if "cyber" in text or "6 hour" in text or "6-hour" in text:
        conflicts.append(
            {
                "id": f"CF-{suffix}-204",
                "regulation_id": regulation["id"],
                "new_rule": "SEBI Cyber Resilience: incident reporting within 6 hours",
                "existing_policy": "Internal Cyber Incident SOP §4.1: reporting within 24 hours",
                "precedent": "SEBI Order WTM/AB/2024/138 · penalty ₹1.1Cr for delayed reporting",
                "recommendation": "Update SOP to 6h, configure escalation at T+3h, auto-draft regulator email at T+4h, and board notify at T+5h.",
                "confidence": 91,
                "status": "Escalated",
                "route": "Legal + CISO",
            }
        )

    if "kyc" in text or "10 year" in text or "10-year" in text:
        conflicts.append(
            {
                "id": f"CF-{suffix}-203",
                "regulation_id": regulation["id"],
                "new_rule": "RBI Digital KYC: 10-year record retention",
                "existing_policy": "DR/Backup Policy §7: archival window 8 years",
                "precedent": "RBI Master Direction KYC retention guidance",
                "recommendation": "Extend cold storage lifecycle to 10 years, update retrieval controls, and record legal approval.",
                "confidence": 95,
                "status": "AI Resolved",
                "route": "IT + Compliance",
            }
        )

    if not conflicts and any(m.get("risk") == "Critical" for m in maps):
        conflicts.append(
            {
                "id": f"CF-{suffix}-201",
                "regulation_id": regulation["id"],
                "new_rule": "Critical regulatory obligation with customer or reporting impact",
                "existing_policy": "Internal policy requires legal review before operational closure",
                "precedent": "Human-in-the-loop control for critical compliance actions",
                "recommendation": "Escalate interpretation note to Legal Head before final closure.",
                "confidence": 82,
                "status": "Human Review",
                "route": "Legal Head",
            }
        )

    return conflicts
