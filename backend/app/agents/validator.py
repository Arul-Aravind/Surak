from __future__ import annotations

import re


KEYWORDS = {
    "Updated SOP": ["sop", "policy", "procedure", "runbook"],
    "System screenshot": ["screenshot", "screen", "ui", "workflow"],
    "Approval log": ["approval", "sign-off", "signed", "approved"],
    "LOS configuration": ["los", "configuration", "config"],
    "UAT log": ["uat", "test", "signed off"],
    "Borrower UI screenshot": ["borrower", "ui", "screenshot"],
    "Runbook": ["runbook", "incident", "response"],
    "Paging configuration": ["pager", "paging", "escalation"],
    "Board minutes": ["board", "minutes", "resolution"],
    "Approved playbook": ["playbook", "approved"],
    "Training record": ["training", "attendance"],
}


def _matches(requirement: str, haystack: str) -> bool:
    terms = KEYWORDS.get(requirement, re.findall(r"[a-zA-Z]{4,}", requirement.lower()))
    return any(term.lower() in haystack for term in terms)


def validate(map_item: dict, file_name: str, claim: str, extracted_text: str = "") -> dict:
    required = map_item.get("evidence_required") or []
    haystack = f"{file_name} {claim} {extracted_text}".lower()
    matched = [item for item in required if _matches(item, haystack)]
    missing = [item for item in required if item not in matched]

    if not required:
        score = 70
    else:
        score = int((len(matched) / len(required)) * 100)
    if "approved" in haystack or "sign-off" in haystack:
        score = min(100, score + 6)
    if "draft" in haystack or "sample" in haystack:
        score = max(0, score - 12)

    if score >= 90 and not missing:
        status = "Valid"
        next_action = "Close MAP after reviewer confirmation"
        reason = "Evidence matches every required proof type and includes approval language."
    elif score >= 45:
        status = "Partially Valid"
        next_action = "Request additional evidence"
        reason = f"Evidence supports part of the MAP, but missing: {', '.join(missing)}."
    else:
        status = "Invalid"
        next_action = "Reject and resubmit"
        reason = "Evidence does not directly prove the required compliance action."

    return {
        "validation_status": status,
        "validation_score": score,
        "matched_items": matched,
        "missing_items": missing,
        "validator_notes": reason,
        "next_action": next_action,
        "confidence": max(65, min(98, score if score else 68)),
    }
