from __future__ import annotations

from datetime import date, timedelta


OWNER_MATRIX = {
    "Compliance": ("S. Iyer", "Legal Head"),
    "Operations": ("P. Mehta", "S. Iyer"),
    "IT": ("V. Joshi", "CISO"),
    "Risk": ("N. Rao", "K. Verma"),
    "Product": ("A. Khan", "R. Bose"),
    "Legal": ("T. Singh", "U. Shah"),
    "Audit": ("H. Nair", "Audit Committee"),
}


def owner_for_department(department: str) -> tuple[str, str]:
    primary = department.split("+")[0].strip()
    return OWNER_MATRIX.get(primary, ("Compliance Manager", "Legal Head"))


def smart_deadline(effective_date: str, risk: str, index: int = 0) -> str:
    try:
        effective = date.fromisoformat(effective_date)
    except ValueError:
        effective = date.today() + timedelta(days=45)
    buffer_days = 21 if risk == "Critical" else 14 if risk == "High" else 7
    candidate = effective - timedelta(days=buffer_days - index)
    return max(candidate, date.today() + timedelta(days=3 + index)).isoformat()
