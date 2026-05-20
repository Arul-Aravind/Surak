from __future__ import annotations

from .router import owner_for_department, smart_deadline


def _map(
    *,
    idx: int,
    regulation_id: str,
    title: str,
    description: str,
    clause: str,
    obligation: str,
    department: str,
    effective_date: str,
    risk: str,
    evidence: list[str],
    confidence: int,
) -> dict:
    owner, reviewer = owner_for_department(department)
    suffix = regulation_id.split("-")[-1].replace("_", "")[-6:]
    return {
        "id": f"MAP-{suffix}-{idx:03}",
        "regulation_id": regulation_id,
        "title": title,
        "description": description,
        "source_clause": clause,
        "obligation": obligation,
        "department": department,
        "owner": owner,
        "reviewer": reviewer,
        "deadline": smart_deadline(effective_date, risk, idx),
        "risk": risk,
        "evidence_required": evidence,
        "status": "Assigned" if idx % 2 == 0 else "Drafted",
        "confidence": confidence,
        "human_review_required": risk == "Critical" and confidence < 90,
    }


def generate_maps(regulation: dict) -> list[dict]:
    text = f"{regulation.get('title', '')} {regulation.get('raw_text', '')}".lower()
    reg_id = regulation["id"]
    effective = regulation["effective_date"]

    maps: list[dict] = []
    if "kyc" in text or "digital lending" in text or "borrower" in text:
        maps.extend(
            [
                _map(
                    idx=1,
                    regulation_id=reg_id,
                    title="Update Digital KYC Verification SOP",
                    description="Revise the customer onboarding SOP to include liveness checks, reviewer sign-off, and revised retention controls.",
                    clause="§3.4 Digital KYC controls",
                    obligation="Introduce verifiable digital KYC liveness and preserve customer records as required by the amended direction.",
                    department="Operations",
                    effective_date=effective,
                    risk="Critical",
                    evidence=["Updated SOP", "System screenshot", "Approval log"],
                    confidence=94,
                ),
                _map(
                    idx=2,
                    regulation_id=reg_id,
                    title="Add Pre-Disbursement Disclosure Check",
                    description="Modify the loan origination workflow so mandatory borrower disclosures appear before agreement execution.",
                    clause="§5.1 Borrower disclosure timing",
                    obligation="Ensure disclosures are acknowledged before loan agreement execution.",
                    department="Product",
                    effective_date=effective,
                    risk="High",
                    evidence=["LOS configuration", "UAT log", "Borrower UI screenshot"],
                    confidence=92,
                ),
                _map(
                    idx=3,
                    regulation_id=reg_id,
                    title="Extend KYC Record Retention to 10 Years",
                    description="Update archival lifecycle policy and storage jobs for KYC artifacts.",
                    clause="§5.2 Record retention",
                    obligation="Retain KYC evidence for 10 years and make retrieval auditable.",
                    department="IT",
                    effective_date=effective,
                    risk="High",
                    evidence=["Retention policy diff", "Storage lifecycle config", "Retrieval test log"],
                    confidence=95,
                ),
                _map(
                    idx=4,
                    regulation_id=reg_id,
                    title="Train Support Team on Revised Disclosure Process",
                    description="Roll out process training and publish escalation guidance for borrower disclosure complaints.",
                    clause="Annexure A customer communication",
                    obligation="Ensure customer-facing teams understand the new disclosure timing and evidence capture.",
                    department="Compliance",
                    effective_date=effective,
                    risk="Medium",
                    evidence=["Training record", "Attendance log", "Updated FAQ"],
                    confidence=89,
                ),
            ]
        )

    if "cyber" in text or "incident" in text or "6 hour" in text or "6-hour" in text:
        maps.extend(
            [
                _map(
                    idx=5,
                    regulation_id=reg_id,
                    title="Update Cyber Incident Reporting Timeline (6h)",
                    description="Revise the incident response runbook and paging workflow from 24 hours to 6 hours.",
                    clause="§4.1 Cyber incident reporting",
                    obligation="Report qualifying cyber incidents to the regulator within 6 hours.",
                    department="IT",
                    effective_date=effective,
                    risk="Critical",
                    evidence=["Runbook", "Paging configuration", "Regulator email template"],
                    confidence=91,
                ),
                _map(
                    idx=6,
                    regulation_id=reg_id,
                    title="Board Sign-off on Cyber Crisis Playbook",
                    description="Obtain board-approved crisis playbook and store minutes in audit repository.",
                    clause="§4.3 Board crisis governance",
                    obligation="Maintain board-approved cyber crisis governance evidence.",
                    department="Legal",
                    effective_date=effective,
                    risk="Critical",
                    evidence=["Board minutes", "Approved playbook", "CISO sign-off"],
                    confidence=90,
                ),
            ]
        )

    if "beneficial ownership" in text or "sbo" in text or "ben-2" in text:
        maps.append(
            _map(
                idx=7,
                regulation_id=reg_id,
                title="Add Beneficial Ownership Declaration Workflow",
                description="Rescan shareholding records and introduce BEN-2A filing evidence capture.",
                clause="Rule 9 Significant Beneficial Ownership",
                obligation="Identify beneficial owners at the revised threshold and file within the shortened disclosure window.",
                department="Legal",
                effective_date=effective,
                risk="High",
                evidence=["BEN-2A filing", "Register extract", "MCA acknowledgement"],
                confidence=89,
            )
        )

    if not maps:
        maps.extend(
            [
                _map(
                    idx=8,
                    regulation_id=reg_id,
                    title=f"Interpret and operationalize {regulation['source']} update",
                    description="Review the regulatory text, identify impacted internal policies, and create department-specific execution tasks.",
                    clause="Document obligations",
                    obligation="Convert the new regulatory update into approved internal controls.",
                    department="Compliance",
                    effective_date=effective,
                    risk=regulation.get("urgency", "Medium"),
                    evidence=["Legal interpretation note", "Updated control checklist", "Compliance sign-off"],
                    confidence=82,
                )
            ]
        )

    return maps
