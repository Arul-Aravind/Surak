from __future__ import annotations

from datetime import date


def run_simulation(regulation: dict, maps: list[dict]) -> dict:
    departments = sorted({m["department"] for m in maps})
    systems_impacted = 3 if any("KYC" in m["title"] or "Disclosure" in m["title"] for m in maps) else 2
    critical_maps = sum(1 for m in maps if m["risk"] == "Critical")
    high_maps = sum(1 for m in maps if m["risk"] == "High")
    cost_lakhs = round(8.5 + critical_maps * 5.0 + high_maps * 2.5 + systems_impacted * 1.5, 1)
    penalty_lakhs = round(cost_lakhs * (9 + critical_maps * 2.0), 1)
    try:
        days_until_deadline = (date.fromisoformat(regulation["effective_date"]) - date.today()).days
    except ValueError:
        days_until_deadline = 30
    minimum_completion_time = min(45, 9 + len(maps) * 3 + systems_impacted * 2)
    deadline_risk = "High" if days_until_deadline <= minimum_completion_time + 5 else "Medium"

    return {
        "regulation_id": regulation["id"],
        "regulation": regulation["title"],
        "departments_impacted": len(departments),
        "departments": departments,
        "systems_impacted": systems_impacted,
        "estimated_compliance_cost": f"₹{cost_lakhs}L",
        "estimated_compliance_cost_lakhs": cost_lakhs,
        "estimated_penalty_exposure": f"₹{round(penalty_lakhs / 100, 2)}Cr",
        "estimated_penalty_exposure_lakhs": penalty_lakhs,
        "minimum_completion_time": f"{minimum_completion_time} days",
        "minimum_completion_days": minimum_completion_time,
        "days_until_deadline": max(days_until_deadline, 0),
        "recommendation": "Start today" if deadline_risk == "High" else "Start this week",
        "deadline_risk": deadline_risk,
        "capacity": [
            {"dept": "Legal", "capacity": 85, "required": 110 if "Legal" in departments else 55},
            {"dept": "IT", "capacity": 90, "required": 70 if "IT" in departments else 35},
            {"dept": "Risk", "capacity": 70, "required": 60 if "Risk" in departments else 28},
            {"dept": "Operations", "capacity": 80, "required": 95 if "Operations" in departments else 44},
            {"dept": "Product", "capacity": 60, "required": 35 if "Product" in departments else 24},
        ],
        "timeline": [
            {"phase": "Gap Analysis", "days": 3},
            {"phase": "SOP Drafting", "days": 4},
            {"phase": "System Config", "days": max(4, systems_impacted * 2)},
            {"phase": "UAT", "days": 4},
            {"phase": "Evidence Pack", "days": 2},
            {"phase": "Sign-off", "days": 2},
        ],
        "risk_grid": [[4, 2, 3, 5, 1], [3, 1, 2, 4, 1], [5, 3, 4, 5, 2], [4, 2, 3, 4, 1]],
    }
