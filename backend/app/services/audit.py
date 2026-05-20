from __future__ import annotations

import hashlib
import json
from typing import Any

from ..database import connect, dumps


def _hash_event(payload: dict[str, Any], previous_hash: str) -> str:
    material = json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(f"{material}|{previous_hash}".encode("utf-8")).hexdigest()


def append_audit_log(
    *,
    event_type: str,
    entity_type: str,
    entity_id: str,
    performed_by: str,
    agent_name: str,
    old_value: Any = None,
    new_value: Any = None,
) -> dict[str, Any]:
    with connect() as conn:
        previous = conn.execute(
            "SELECT current_hash FROM audit_logs ORDER BY id DESC LIMIT 1",
        ).fetchone()
        previous_hash = previous["current_hash"] if previous else "GENESIS"
        payload = {
            "event_type": event_type,
            "entity_type": entity_type,
            "entity_id": entity_id,
            "performed_by": performed_by,
            "agent_name": agent_name,
            "old_value": old_value,
            "new_value": new_value,
        }
        current_hash = _hash_event(payload, previous_hash)
        cursor = conn.execute(
            """
            INSERT INTO audit_logs(
              event_type, entity_type, entity_id, performed_by, agent_name,
              old_value, new_value, current_hash, previous_hash
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                event_type,
                entity_type,
                entity_id,
                performed_by,
                agent_name,
                dumps(old_value),
                dumps(new_value),
                current_hash,
                previous_hash,
            ),
        )
        row = conn.execute("SELECT * FROM audit_logs WHERE id = ?", (cursor.lastrowid,)).fetchone()
        return dict(row)


def verify_chain() -> dict[str, Any]:
    with connect() as conn:
        rows = [dict(row) for row in conn.execute("SELECT * FROM audit_logs ORDER BY id ASC").fetchall()]
    previous_hash = "GENESIS"
    for row in rows:
        payload = {
            "event_type": row["event_type"],
            "entity_type": row["entity_type"],
            "entity_id": row["entity_id"],
            "performed_by": row["performed_by"],
            "agent_name": row["agent_name"],
            "old_value": json.loads(row["old_value"]) if row["old_value"] else None,
            "new_value": json.loads(row["new_value"]) if row["new_value"] else None,
        }
        if row["previous_hash"] != previous_hash:
            return {"valid": False, "broken_at": row["id"], "events": len(rows)}
        expected = _hash_event(payload, previous_hash)
        if expected != row["current_hash"]:
            return {"valid": False, "broken_at": row["id"], "events": len(rows)}
        previous_hash = row["current_hash"]
    return {"valid": True, "root_hash": previous_hash, "events": len(rows)}
