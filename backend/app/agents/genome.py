from __future__ import annotations


def impact_for_map(map_item: dict) -> dict:
    text = f"{map_item.get('title', '')} {map_item.get('description', '')}".lower()
    impacted_sops = []
    systems = []
    controls = []
    cascading = []

    if "kyc" in text or "onboarding" in text:
        impacted_sops += ["Customer Onboarding SOP §3.4", "Digital KYC SOP §2.1", "AML Verification SOP §7.2"]
        systems += ["CRM", "KYC Engine", "Document Management System"]
        controls += ["CDD Control", "Customer Consent Control", "KYC Evidence Retention Control"]
        cascading += ["Customer onboarding workflow must change", "KYC evidence format must change", "System audit logs must be retained"]
    if "disclosure" in text or "loan" in text:
        impacted_sops += ["Loan Disclosure SOP §5.1", "Customer Communication SOP §4.2"]
        systems += ["Loan Origination System", "CRM"]
        controls += ["Borrower Disclosure Control"]
        cascading += ["Borrower UI must block agreement execution until disclosure acknowledgement"]
    if "cyber" in text or "incident" in text:
        impacted_sops += ["Cyber Incident SOP §4.1", "Technology Risk SOP §9"]
        systems += ["Incident Reporting Portal", "PagerDuty", "SIEM"]
        controls += ["Cyber Escalation Control", "Regulator Notification Control"]
        cascading += ["Escalation timer must trigger at T+3h", "CISO and Legal must receive auto-drafted notification"]

    departments = sorted({map_item.get("department", "Compliance"), "Compliance"})
    if map_item.get("department") != "Legal":
        departments.append("Legal")

    return {
        "map_id": map_item["id"],
        "impacted_sops": sorted(set(impacted_sops)) or ["Regulatory Change Intake SOP §1"],
        "impacted_systems": sorted(set(systems)) or ["Document Management System"],
        "impacted_departments": departments,
        "impacted_controls": sorted(set(controls)) or ["Compliance Review Control"],
        "impact_score": min(96, 58 + (18 if map_item.get("risk") == "Critical" else 10) + len(systems) * 4 + len(impacted_sops) * 2),
        "cascading_effects": cascading or ["Compliance checklist, owner assignment, and evidence template must be refreshed"],
        "confidence": 91 if impacted_sops else 78,
    }


def graph_payload() -> dict:
    nodes = [
        {"id": "r1", "type": "regulation", "label": "RBI Digital KYC Amendment", "sub": "RBI-2026-014", "impact": 92, "x": 0, "y": 120},
        {"id": "s1", "type": "sop", "label": "Customer Onboarding SOP", "sub": "v4 · draft", "impact": 78, "x": 280, "y": 0},
        {"id": "s2", "type": "sop", "label": "AML Monitoring SOP", "sub": "v6 · live", "impact": 64, "x": 280, "y": 240},
        {"id": "sys1", "type": "system", "label": "CRM System", "sub": "Salesforce · prod", "impact": 71, "x": 560, "y": 0},
        {"id": "sys2", "type": "system", "label": "Loan Origination System", "sub": "internal · v12", "impact": 66, "x": 560, "y": 120},
        {"id": "sys3", "type": "system", "label": "Transaction Monitoring", "sub": "Actimize", "impact": 59, "x": 560, "y": 240},
        {"id": "d1", "type": "department", "label": "Operations Team", "sub": "84 members", "impact": 73, "x": 840, "y": 60},
        {"id": "d2", "type": "department", "label": "Risk Team", "sub": "31 members", "impact": 65, "x": 840, "y": 200},
        {"id": "c1", "type": "control", "label": "Liveness Verification Control", "sub": "C-204", "impact": 88, "x": 1120, "y": 0},
        {"id": "c2", "type": "control", "label": "Threshold Tuning Control", "sub": "C-117", "impact": 70, "x": 1120, "y": 240},
        {"id": "e1", "type": "evidence", "label": "Updated_KYC_SOP.pdf", "sub": "Partially Valid · 76%", "impact": 76, "x": 1400, "y": 60},
        {"id": "e2", "type": "evidence", "label": "AML_Tuning_Backtest.xlsx", "sub": "Valid · 96%", "impact": 96, "x": 1400, "y": 200},
        {"id": "o1", "type": "owner", "label": "P. Mehta", "sub": "Ops · MAP-1041", "x": 1680, "y": 60},
        {"id": "o2", "type": "owner", "label": "N. Rao", "sub": "Risk · MAP-1043", "x": 1680, "y": 200},
    ]
    edges = [
        ("r1", "s1"), ("r1", "s2"), ("s1", "sys1"), ("s1", "sys2"), ("s2", "sys3"),
        ("sys1", "d1"), ("sys2", "d1"), ("sys3", "d2"), ("d1", "c1"), ("d2", "c2"),
        ("c1", "e1"), ("c2", "e2"), ("e1", "o1"), ("e2", "o2"),
    ]
    return {
        "nodes": nodes,
        "edges": [{"id": f"edge-{idx}", "source": s, "target": t, "animated": idx in (0, 1, 10, 11)} for idx, (s, t) in enumerate(edges)],
        "impact_chain": [
            "RBI Digital KYC",
            "Customer Onboarding SOP §3.4",
            "CRM + LOS",
            "Operations Team",
            "Updated_KYC_SOP.pdf",
            "Audit Pack APB-Q2-2026",
        ],
    }
