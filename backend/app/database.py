from __future__ import annotations

import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Iterable


BASE_DIR = Path(__file__).resolve().parents[1]
DB_PATH = Path(os.getenv("COMPLIGENOME_DB", BASE_DIR / "data" / "compligenome.db"))
STORAGE_DIR = Path(os.getenv("COMPLIGENOME_STORAGE", BASE_DIR / "storage"))


def dumps(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


def loads(value: str | bytes | None, default: Any = None) -> Any:
    if value in (None, ""):
        return default
    try:
        return json.loads(value)
    except (TypeError, json.JSONDecodeError):
        return default


@contextmanager
def connect() -> Iterable[sqlite3.Connection]:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    STORAGE_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def row_to_dict(row: sqlite3.Row | None) -> dict[str, Any] | None:
    return dict(row) if row is not None else None


def fetch_all(query: str, params: tuple[Any, ...] = ()) -> list[dict[str, Any]]:
    with connect() as conn:
        return [dict(row) for row in conn.execute(query, params).fetchall()]


def fetch_one(query: str, params: tuple[Any, ...] = ()) -> dict[str, Any] | None:
    with connect() as conn:
        row = conn.execute(query, params).fetchone()
        return row_to_dict(row)


def init_db() -> None:
    with connect() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS regulations (
              id TEXT PRIMARY KEY,
              source TEXT NOT NULL,
              title TEXT NOT NULL,
              type TEXT NOT NULL,
              published_date TEXT,
              detected_date TEXT NOT NULL,
              effective_date TEXT NOT NULL,
              url TEXT,
              document_hash TEXT NOT NULL,
              urgency TEXT NOT NULL,
              status TEXT NOT NULL,
              raw_text TEXT NOT NULL,
              summary TEXT NOT NULL,
              diff TEXT NOT NULL,
              metadata_json TEXT NOT NULL DEFAULT '{}',
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS maps (
              id TEXT PRIMARY KEY,
              regulation_id TEXT NOT NULL,
              title TEXT NOT NULL,
              description TEXT NOT NULL,
              source_clause TEXT NOT NULL,
              obligation TEXT NOT NULL,
              department TEXT NOT NULL,
              owner TEXT NOT NULL,
              reviewer TEXT NOT NULL,
              deadline TEXT NOT NULL,
              risk TEXT NOT NULL,
              evidence_required_json TEXT NOT NULL,
              status TEXT NOT NULL,
              confidence INTEGER NOT NULL,
              human_review_required INTEGER NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (regulation_id) REFERENCES regulations(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS sops (
              id TEXT PRIMARY KEY,
              title TEXT NOT NULL,
              department TEXT NOT NULL,
              version TEXT NOT NULL,
              content TEXT NOT NULL,
              owner TEXT NOT NULL,
              status TEXT NOT NULL,
              last_updated TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS systems (
              id TEXT PRIMARY KEY,
              name TEXT NOT NULL,
              department TEXT NOT NULL,
              owner TEXT NOT NULL,
              criticality TEXT NOT NULL,
              description TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS controls (
              id TEXT PRIMARY KEY,
              name TEXT NOT NULL,
              department TEXT NOT NULL,
              system_id TEXT,
              description TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS conflicts (
              id TEXT PRIMARY KEY,
              regulation_id TEXT NOT NULL,
              new_rule TEXT NOT NULL,
              existing_policy TEXT NOT NULL,
              precedent TEXT NOT NULL,
              recommendation TEXT NOT NULL,
              confidence INTEGER NOT NULL,
              status TEXT NOT NULL,
              route TEXT NOT NULL,
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (regulation_id) REFERENCES regulations(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS simulations (
              regulation_id TEXT PRIMARY KEY,
              payload_json TEXT NOT NULL,
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (regulation_id) REFERENCES regulations(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS evidence (
              id TEXT PRIMARY KEY,
              map_id TEXT NOT NULL,
              uploaded_by TEXT NOT NULL,
              file_name TEXT NOT NULL,
              file_path TEXT NOT NULL,
              file_type TEXT NOT NULL,
              file_size INTEGER NOT NULL,
              claim TEXT NOT NULL,
              uploaded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
              validation_status TEXT NOT NULL,
              validation_score INTEGER NOT NULL,
              missing_items_json TEXT NOT NULL,
              matched_items_json TEXT NOT NULL,
              validator_notes TEXT NOT NULL,
              next_action TEXT NOT NULL,
              FOREIGN KEY (map_id) REFERENCES maps(id) ON DELETE CASCADE
            );

            CREATE TABLE IF NOT EXISTS reports (
              id TEXT PRIMARY KEY,
              report_type TEXT NOT NULL,
              regulation_id TEXT,
              title TEXT NOT NULL,
              status TEXT NOT NULL,
              readiness_score INTEGER NOT NULL,
              html TEXT NOT NULL,
              payload_json TEXT NOT NULL,
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS audit_logs (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              event_type TEXT NOT NULL,
              entity_type TEXT NOT NULL,
              entity_id TEXT NOT NULL,
              performed_by TEXT NOT NULL,
              agent_name TEXT NOT NULL,
              timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
              old_value TEXT,
              new_value TEXT,
              current_hash TEXT NOT NULL,
              previous_hash TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS settings (
              key TEXT PRIMARY KEY,
              value_json TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS agent_runs (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              agent_id TEXT NOT NULL,
              status TEXT NOT NULL,
              input TEXT NOT NULL,
              output TEXT NOT NULL,
              confidence INTEGER NOT NULL,
              runtime_ms INTEGER NOT NULL,
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            """
        )


def upsert_setting(key: str, value: Any) -> None:
    with connect() as conn:
        conn.execute(
            "INSERT INTO settings(key, value_json) VALUES(?, ?) "
            "ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json",
            (key, dumps(value)),
        )


def get_setting(key: str, default: Any = None) -> Any:
    row = fetch_one("SELECT value_json FROM settings WHERE key = ?", (key,))
    if not row:
        return default
    return loads(row["value_json"], default)
