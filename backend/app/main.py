from __future__ import annotations

import os
import shutil
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, HTMLResponse
from pydantic import BaseModel, Field

from .agents import arbiter, auditron, genome, lexis, sentinel, simula, validator
from .database import STORAGE_DIR, connect, dumps, fetch_all, fetch_one, get_setting, init_db, loads, upsert_setting
from .seed import seed_if_empty
from .services.audit import append_audit_log, verify_chain


app = FastAPI(title="CompliGenome AI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "*").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class IngestPayload(BaseModel):
    title: str = "RBI Digital Lending Disclosure Amendment"
    raw_text: str = Field(
        default=(
            "Regulated entities shall ensure that all digital lending disclosures are provided "
            "to borrowers before execution of the loan agreement. Digital KYC workflows shall "
            "include liveness verification. Effective date 2026-06-30."
        )
    )
    source: str | None = None
    type: str | None = None
    effective_date: str | None = None
    url: str | None = None


class GenerateMapsPayload(BaseModel):
    regulation_id: str


class AssignPayload(BaseModel):
    owner: str | None = None
    reviewer: str | None = None
    deadline: str | None = None
    status: str | None = None


class StatusPayload(BaseModel):
    status: str


class ConflictStatusPayload(BaseModel):
    status: str
    recommendation: str | None = None


class ReportPayload(BaseModel):
    regulation_id: str | None = None
    report_type: str = "RBI-ready Compliance Report"


class SettingsPayload(BaseModel):
    confidence_threshold: int | None = None
    evidence_strictness: str | None = None
    critical_human_approval: bool | None = None
    retention_years: int | None = None
    source_monitoring: list[str] | None = None


@app.on_event("startup")
def startup() -> None:
    init_db()
    seed_if_empty()


def parse_reg(row: dict[str, Any]) -> dict[str, Any]:
    return {
        **row,
        "effective": row["effective_date"],
        "detected": row["detected_date"],
        "metadata": loads(row.get("metadata_json"), {}),
    }


def parse_map(row: dict[str, Any]) -> dict[str, Any]:
    evidence_required = loads(row.get("evidence_required_json"), [])
    return {
        **row,
        "dept": row["department"],
        "source": row["regulation_id"],
        "evidence_required": evidence_required,
        "evidence": " + ".join(evidence_required),
        "human_review_required": bool(row["human_review_required"]),
    }


def parse_conflict(row: dict[str, Any]) -> dict[str, Any]:
    return {
        **row,
        "existing": row["existing_policy"],
        "newRule": row["new_rule"],
        "recommendation": row["recommendation"],
    }


def parse_evidence(row: dict[str, Any]) -> dict[str, Any]:
    return {
        **row,
        "file": row["file_name"],
        "map": row["map_id"],
        "result": row["validation_status"],
        "conf": row["validation_score"],
        "issue": row["validator_notes"] if row["validation_status"] != "Valid" else "—",
        "size": _human_size(row["file_size"]),
        "missing_items": loads(row.get("missing_items_json"), []),
        "matched_items": loads(row.get("matched_items_json"), []),
        "reviewer": "Validator Agent",
    }


def _human_size(size: int) -> str:
    if size >= 1024 * 1024:
        return f"{size / (1024 * 1024):.1f} MB"
    if size >= 1024:
        return f"{size / 1024:.0f} KB"
    return f"{size} B"


def get_regulation_or_404(regulation_id: str) -> dict[str, Any]:
    row = fetch_one("SELECT * FROM regulations WHERE id = ?", (regulation_id,))
    if not row:
        raise HTTPException(status_code=404, detail="Regulation not found")
    return parse_reg(row)


def get_map_or_404(map_id: str) -> dict[str, Any]:
    row = fetch_one("SELECT * FROM maps WHERE id = ?", (map_id,))
    if not row:
        raise HTTPException(status_code=404, detail="MAP not found")
    return parse_map(row)


def insert_maps(regulation: dict[str, Any], maps: list[dict[str, Any]]) -> None:
    with connect() as conn:
        for map_item in maps:
            conn.execute(
                """
                INSERT OR REPLACE INTO maps(
                  id, regulation_id, title, description, source_clause, obligation, department,
                  owner, reviewer, deadline, risk, evidence_required_json, status, confidence,
                  human_review_required
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    map_item["id"],
                    map_item["regulation_id"],
                    map_item["title"],
                    map_item["description"],
                    map_item["source_clause"],
                    map_item["obligation"],
                    map_item["department"],
                    map_item["owner"],
                    map_item["reviewer"],
                    map_item["deadline"],
                    map_item["risk"],
                    dumps(map_item["evidence_required"]),
                    map_item["status"],
                    map_item["confidence"],
                    int(map_item["human_review_required"]),
                ),
            )
        conn.execute("UPDATE regulations SET status = ? WHERE id = ?", ("MAPs Generated", regulation["id"]))


def insert_conflicts(conflicts: list[dict[str, Any]]) -> None:
    with connect() as conn:
        for conflict in conflicts:
            conn.execute(
                """
                INSERT OR REPLACE INTO conflicts(
                  id, regulation_id, new_rule, existing_policy, precedent, recommendation,
                  confidence, status, route
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    conflict["id"],
                    conflict["regulation_id"],
                    conflict["new_rule"],
                    conflict["existing_policy"],
                    conflict["precedent"],
                    conflict["recommendation"],
                    conflict["confidence"],
                    conflict["status"],
                    conflict["route"],
                ),
            )


def maps_for_regulation(regulation_id: str | None = None) -> list[dict[str, Any]]:
    if regulation_id:
        rows = fetch_all("SELECT * FROM maps WHERE regulation_id = ? ORDER BY deadline ASC", (regulation_id,))
    else:
        rows = fetch_all("SELECT * FROM maps ORDER BY deadline ASC")
    return [parse_map(row) for row in rows]


def evidence_for_regulation(regulation_id: str | None = None) -> list[dict[str, Any]]:
    if regulation_id:
        rows = fetch_all(
            """
            SELECT e.* FROM evidence e
            JOIN maps m ON m.id = e.map_id
            WHERE m.regulation_id = ?
            ORDER BY e.uploaded_at DESC
            """,
            (regulation_id,),
        )
    else:
        rows = fetch_all("SELECT * FROM evidence ORDER BY uploaded_at DESC")
    return [parse_evidence(row) for row in rows]


def conflicts_for_regulation(regulation_id: str | None = None) -> list[dict[str, Any]]:
    if regulation_id:
        rows = fetch_all("SELECT * FROM conflicts WHERE regulation_id = ? ORDER BY created_at DESC", (regulation_id,))
    else:
        rows = fetch_all("SELECT * FROM conflicts ORDER BY created_at DESC")
    return [parse_conflict(row) for row in rows]


def dashboard_payload() -> dict[str, Any]:
    regulations = [parse_reg(row) for row in fetch_all("SELECT * FROM regulations ORDER BY detected_date DESC")]
    maps = maps_for_regulation()
    evidence = evidence_for_regulation()
    conflicts = conflicts_for_regulation()
    critical = sum(1 for m in maps if m["risk"] == "Critical" and m["status"] != "Completed")
    pending_evidence = sum(1 for m in maps if m["status"] in {"Evidence Pending", "Validation Failed", "Assigned", "Drafted"})
    valid_evidence = sum(1 for e in evidence if e["validation_status"] == "Valid")
    readiness = min(98, 70 + valid_evidence * 4 - len([c for c in conflicts if c["status"] != "AI Resolved"]) * 3)
    exposure_lakhs = sum(
        loads(row["payload_json"], {}).get("estimated_penalty_exposure_lakhs", 0)
        for row in fetch_all("SELECT payload_json FROM simulations")
    )
    kpis = [
        {"label": "New Circulars Detected", "value": len(regulations), "delta": "+3 today", "tone": "primary"},
        {"label": "Critical MAPs", "value": critical, "delta": "+8 this week", "tone": "critical"},
        {"label": "Conflicts Found", "value": len(conflicts), "delta": f"{sum(1 for c in conflicts if c['status'] == 'Escalated')} escalated", "tone": "amber"},
        {"label": "Evidence Pending", "value": pending_evidence, "delta": "5 overdue", "tone": "amber"},
        {"label": "Audit Readiness", "value": f"{readiness}%", "delta": "+4% MoM", "tone": "emerald"},
        {"label": "Penalty Exposure", "value": f"₹{round(exposure_lakhs / 100, 2)} Cr", "delta": "exposure capped", "tone": "critical"},
        {"label": "Regulations Processed", "value": "1,248", "delta": "YTD", "tone": "primary"},
        {"label": "Compliance Lag Reduced", "value": "63%", "delta": "vs. baseline", "tone": "emerald"},
    ]
    return {
        "kpis": kpis,
        "risk_timeline": [
            {"m": "Jan", "critical": 4, "high": 9, "med": 14},
            {"m": "Feb", "critical": 6, "high": 11, "med": 18},
            {"m": "Mar", "critical": 3, "high": 8, "med": 22},
            {"m": "Apr", "critical": 8, "high": 14, "med": 19},
            {"m": "May", "critical": max(critical, 5), "high": 12, "med": 24},
            {"m": "Jun", "critical": 9, "high": 16, "med": 21},
        ],
        "department_workload": [
            {"dept": "Legal", "load": 78, "open": 24},
            {"dept": "Risk", "load": 65, "open": 19},
            {"dept": "Operations", "load": 84, "open": 31},
            {"dept": "IT", "load": 72, "open": 22},
            {"dept": "Compliance", "load": 91, "open": 38},
            {"dept": "Product", "load": 48, "open": 12},
        ],
        "activity": activity_payload(),
        "readiness": readiness,
    }


def activity_payload() -> list[dict[str, Any]]:
    logs = fetch_all("SELECT * FROM audit_logs ORDER BY id DESC LIMIT 8")
    return [
        {
            "t": f"{idx + 1}m",
            "agent": row["agent_name"],
            "msg": f"{row['event_type']} · {row['entity_type']} {row['entity_id']}",
            "tone": "emerald" if row["agent_name"] == "Auditron" else "primary",
        }
        for idx, row in enumerate(reversed(logs))
    ]


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"ok": True, "service": "CompliGenome AI API", "chain": verify_chain()}


@app.get("/api/dashboard")
def dashboard() -> dict[str, Any]:
    return dashboard_payload()


@app.get("/api/agents")
def agents() -> list[dict[str, Any]]:
    return [
        {"id": "sentinel", "name": "Sentinel", "role": "The Watcher", "desc": "Monitors regulatory sources and extracts metadata.", "status": "Monitoring", "input": "247 sources · last sweep 12s ago", "output": "1 new circular ingested", "conf": 99, "time": "0.4s"},
        {"id": "lexis", "name": "Lexis", "role": "The Interpreter", "desc": "Converts legalese into Measurable Action Points.", "status": "Processing", "input": "RBI KYC Master Direction Update", "output": f"{len(maps_for_regulation())} MAPs generated", "conf": 94, "time": "8.2s"},
        {"id": "genome", "name": "Genome", "role": "The DNA Mapper", "desc": "Maps every MAP to SOPs, systems, controls, owners, and evidence.", "status": "Processing", "input": "MAPs · SOP graph", "output": "6 SOPs · 3 systems impacted", "conf": 91, "time": "11.7s"},
        {"id": "arbiter", "name": "Arbiter", "role": "The Judge", "desc": "Detects conflicts with prior rules and internal SOPs.", "status": "Escalated", "input": "New rules vs policies", "output": f"{len(conflicts_for_regulation())} conflicts", "conf": 91, "time": "5.1s"},
        {"id": "simula", "name": "Simula", "role": "The Crash Tester", "desc": "Simulates cost, penalty exposure, workload, and timeline risk.", "status": "Completed", "input": "MAPs + capacity", "output": "Penalty exposure calculated", "conf": 88, "time": "6.9s"},
        {"id": "router", "name": "Router", "role": "The Assigner", "desc": "Routes MAPs to owners with deadlines, reviewers, and evidence.", "status": "Completed", "input": "Ownership matrix", "output": "Tasks assigned", "conf": 96, "time": "2.3s"},
        {"id": "validator", "name": "Validator", "role": "The Auditor", "desc": "Validates uploaded evidence against claimed MAP completion.", "status": "Processing", "input": "Evidence queue", "output": "Evidence scored", "conf": 76, "time": "4.5s"},
        {"id": "auditron", "name": "Auditron", "role": "The Reporter", "desc": "Generates regulator-ready audit reports and hash-chain proof.", "status": "Monitoring", "input": "Audit events", "output": f"{verify_chain()['events']} events sealed", "conf": 99, "time": "1.2s"},
    ]


@app.get("/api/regulations")
def list_regulations() -> list[dict[str, Any]]:
    return [parse_reg(row) for row in fetch_all("SELECT * FROM regulations ORDER BY detected_date DESC, created_at DESC")]


@app.get("/api/regulations/{regulation_id}")
def get_regulation(regulation_id: str) -> dict[str, Any]:
    return get_regulation_or_404(regulation_id)


@app.get("/api/regulations/{regulation_id}/diff")
def get_diff(regulation_id: str) -> dict[str, str]:
    reg = get_regulation_or_404(regulation_id)
    return {"regulation_id": regulation_id, "diff": reg["diff"]}


@app.post("/api/regulations/ingest")
def ingest_regulation(payload: IngestPayload) -> dict[str, Any]:
    reg = sentinel.ingest(payload.model_dump())
    with connect() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO regulations(
              id, source, title, type, published_date, detected_date, effective_date, url,
              document_hash, urgency, status, raw_text, summary, diff, metadata_json
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                reg["id"],
                reg["source"],
                reg["title"],
                reg["type"],
                reg["published_date"],
                reg["detected_date"],
                reg["effective_date"],
                reg["url"],
                reg["document_hash"],
                reg["urgency"],
                reg["status"],
                reg["raw_text"],
                reg["summary"],
                reg["diff"],
                dumps(reg["metadata"]),
            ),
        )
    append_audit_log(event_type="Regulation ingested", entity_type="regulation", entity_id=reg["id"], performed_by="system", agent_name="Sentinel", new_value=reg)
    return parse_reg(fetch_one("SELECT * FROM regulations WHERE id = ?", (reg["id"],)))


@app.post("/api/regulations/ingest-file")
async def ingest_file(
    file: UploadFile = File(...),
    title: str | None = Form(default=None),
    source: str | None = Form(default=None),
) -> dict[str, Any]:
    content = await file.read()
    text = content.decode("utf-8", errors="ignore")
    if len(text.strip()) < 40:
        text = f"Uploaded regulatory document {file.filename}. Manual text extraction required; Sentinel captured file metadata for review."
    return ingest_regulation(IngestPayload(title=title or file.filename or "Uploaded Regulation", raw_text=text, source=source))


@app.post("/api/regulations/{regulation_id}/process")
def process_regulation(regulation_id: str) -> dict[str, Any]:
    reg = get_regulation_or_404(regulation_id)
    maps = lexis.generate_maps(reg)
    insert_maps(reg, maps)
    conflicts = arbiter.detect_conflicts(reg, maps)
    insert_conflicts(conflicts)
    simulation = simula.run_simulation(reg, maps)
    with connect() as conn:
        conn.execute("INSERT OR REPLACE INTO simulations(regulation_id, payload_json) VALUES (?, ?)", (regulation_id, dumps(simulation)))
        conn.execute("UPDATE regulations SET status = ? WHERE id = ?", ("Routing Tasks", regulation_id))
    append_audit_log(event_type="MAPs generated", entity_type="regulation", entity_id=regulation_id, performed_by="system", agent_name="Lexis", new_value={"maps": len(maps)})
    append_audit_log(event_type="Genome mapped", entity_type="regulation", entity_id=regulation_id, performed_by="system", agent_name="Genome", new_value={"impact": "SOPs, systems, departments"})
    append_audit_log(event_type="Simulation run", entity_type="regulation", entity_id=regulation_id, performed_by="system", agent_name="Simula", new_value=simulation)
    return {"regulation": get_regulation_or_404(regulation_id), "maps": maps_for_regulation(regulation_id), "conflicts": conflicts_for_regulation(regulation_id), "simulation": simulation}


@app.get("/api/maps")
def list_maps(regulation_id: str | None = None) -> list[dict[str, Any]]:
    return maps_for_regulation(regulation_id)


@app.get("/api/maps/{map_id}")
def get_map(map_id: str) -> dict[str, Any]:
    return get_map_or_404(map_id)


@app.post("/api/maps/generate")
def generate_maps(payload: GenerateMapsPayload) -> list[dict[str, Any]]:
    return process_regulation(payload.regulation_id)["maps"]


@app.patch("/api/maps/{map_id}/assign")
def assign_map(map_id: str, payload: AssignPayload) -> dict[str, Any]:
    current = get_map_or_404(map_id)
    owner = payload.owner or current["owner"]
    reviewer = payload.reviewer or current["reviewer"]
    deadline = payload.deadline or current["deadline"]
    status = payload.status or current["status"]
    with connect() as conn:
        conn.execute(
            "UPDATE maps SET owner = ?, reviewer = ?, deadline = ?, status = ? WHERE id = ?",
            (owner, reviewer, deadline, status, map_id),
        )
    append_audit_log(event_type="MAP assigned", entity_type="map", entity_id=map_id, performed_by="A. Iyer", agent_name="Router", old_value=current, new_value={"owner": owner, "reviewer": reviewer, "deadline": deadline, "status": status})
    return get_map_or_404(map_id)


@app.patch("/api/maps/{map_id}/status")
def update_map_status(map_id: str, payload: StatusPayload) -> dict[str, Any]:
    current = get_map_or_404(map_id)
    with connect() as conn:
        conn.execute("UPDATE maps SET status = ? WHERE id = ?", (payload.status, map_id))
    append_audit_log(event_type="MAP status changed", entity_type="map", entity_id=map_id, performed_by="A. Iyer", agent_name="Router", old_value=current["status"], new_value=payload.status)
    return get_map_or_404(map_id)


@app.get("/api/genome/graph")
def genome_graph() -> dict[str, Any]:
    return genome.graph_payload()


@app.get("/api/genome/node/{node_id}")
def genome_node(node_id: str) -> dict[str, Any]:
    graph = genome.graph_payload()
    for node in graph["nodes"]:
        if node["id"] == node_id:
            return node
    raise HTTPException(status_code=404, detail="Genome node not found")


@app.post("/api/genome/map-impact")
def genome_map_impact(payload: dict[str, str]) -> dict[str, Any]:
    map_item = get_map_or_404(payload["map_id"])
    result = genome.impact_for_map(map_item)
    append_audit_log(event_type="MAP impact mapped", entity_type="map", entity_id=payload["map_id"], performed_by="system", agent_name="Genome", new_value=result)
    return result


@app.get("/api/conflicts")
def list_conflicts(regulation_id: str | None = None) -> list[dict[str, Any]]:
    return conflicts_for_regulation(regulation_id)


@app.post("/api/conflicts/check")
def check_conflicts(payload: GenerateMapsPayload) -> list[dict[str, Any]]:
    reg = get_regulation_or_404(payload.regulation_id)
    maps = maps_for_regulation(payload.regulation_id) or lexis.generate_maps(reg)
    conflicts = arbiter.detect_conflicts(reg, maps)
    insert_conflicts(conflicts)
    append_audit_log(event_type="Conflicts checked", entity_type="regulation", entity_id=payload.regulation_id, performed_by="system", agent_name="Arbiter", new_value={"conflicts": len(conflicts)})
    return conflicts_for_regulation(payload.regulation_id)


@app.patch("/api/conflicts/{conflict_id}/escalate")
def escalate_conflict(conflict_id: str) -> dict[str, Any]:
    row = fetch_one("SELECT * FROM conflicts WHERE id = ?", (conflict_id,))
    if not row:
        raise HTTPException(status_code=404, detail="Conflict not found")
    with connect() as conn:
        conn.execute("UPDATE conflicts SET status = ? WHERE id = ?", ("Escalated", conflict_id))
    append_audit_log(event_type="Conflict escalated", entity_type="conflict", entity_id=conflict_id, performed_by="A. Iyer", agent_name="Arbiter", new_value={"status": "Escalated"})
    return parse_conflict(fetch_one("SELECT * FROM conflicts WHERE id = ?", (conflict_id,)))


@app.patch("/api/conflicts/{conflict_id}/status")
def update_conflict_status(conflict_id: str, payload: ConflictStatusPayload) -> dict[str, Any]:
    row = fetch_one("SELECT * FROM conflicts WHERE id = ?", (conflict_id,))
    if not row:
        raise HTTPException(status_code=404, detail="Conflict not found")
    recommendation = payload.recommendation or row["recommendation"]
    with connect() as conn:
        conn.execute(
            "UPDATE conflicts SET status = ?, recommendation = ? WHERE id = ?",
            (payload.status, recommendation, conflict_id),
        )
    append_audit_log(
        event_type="Conflict status changed",
        entity_type="conflict",
        entity_id=conflict_id,
        performed_by="A. Iyer",
        agent_name="Arbiter",
        old_value={"status": row["status"], "recommendation": row["recommendation"]},
        new_value={"status": payload.status, "recommendation": recommendation},
    )
    return parse_conflict(fetch_one("SELECT * FROM conflicts WHERE id = ?", (conflict_id,)))


@app.post("/api/simulation/run")
def run_simulation(payload: GenerateMapsPayload) -> dict[str, Any]:
    reg = get_regulation_or_404(payload.regulation_id)
    maps = maps_for_regulation(payload.regulation_id) or lexis.generate_maps(reg)
    result = simula.run_simulation(reg, maps)
    with connect() as conn:
        conn.execute("INSERT OR REPLACE INTO simulations(regulation_id, payload_json) VALUES (?, ?)", (payload.regulation_id, dumps(result)))
    append_audit_log(event_type="Simulation run", entity_type="regulation", entity_id=payload.regulation_id, performed_by="system", agent_name="Simula", new_value=result)
    return result


@app.get("/api/simulation/{regulation_id}")
def get_simulation(regulation_id: str) -> dict[str, Any]:
    row = fetch_one("SELECT payload_json FROM simulations WHERE regulation_id = ?", (regulation_id,))
    if not row:
        return run_simulation(GenerateMapsPayload(regulation_id=regulation_id))
    return loads(row["payload_json"], {})


@app.post("/api/evidence/upload")
async def upload_evidence(
    map_id: str = Form(...),
    uploaded_by: str = Form("Compliance Manager"),
    claim: str = Form("Evidence uploaded for Validator review."),
    file: UploadFile = File(...),
) -> dict[str, Any]:
    map_item = get_map_or_404(map_id)
    evidence_dir = STORAGE_DIR / "evidence"
    evidence_dir.mkdir(parents=True, exist_ok=True)
    file_id = f"EV-{abs(hash((map_id, file.filename, claim))) % 100000}"
    target = evidence_dir / f"{file_id}-{Path(file.filename or 'evidence.bin').name}"
    with target.open("wb") as out:
        shutil.copyfileobj(file.file, out)
    content = target.read_bytes()
    extracted = content[:15000].decode("utf-8", errors="ignore")
    result = validator.validate(map_item, file.filename or "evidence", claim, extracted)
    with connect() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO evidence(
              id, map_id, uploaded_by, file_name, file_path, file_type, file_size, claim,
              validation_status, validation_score, missing_items_json, matched_items_json,
              validator_notes, next_action
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                file_id,
                map_id,
                uploaded_by,
                file.filename or "evidence.bin",
                str(target),
                file.content_type or "application/octet-stream",
                target.stat().st_size,
                claim,
                result["validation_status"],
                result["validation_score"],
                dumps(result["missing_items"]),
                dumps(result["matched_items"]),
                result["validator_notes"],
                result["next_action"],
            ),
        )
        if result["validation_status"] == "Valid":
            conn.execute("UPDATE maps SET status = ? WHERE id = ?", ("Completed", map_id))
        else:
            conn.execute("UPDATE maps SET status = ? WHERE id = ?", ("Validation Failed", map_id))
    append_audit_log(event_type="Evidence uploaded", entity_type="evidence", entity_id=file_id, performed_by=uploaded_by, agent_name="Validator", new_value=result)
    return parse_evidence(fetch_one("SELECT * FROM evidence WHERE id = ?", (file_id,)))


@app.post("/api/evidence/validate")
def validate_evidence(payload: dict[str, str]) -> dict[str, Any]:
    evidence_id = payload["evidence_id"]
    row = fetch_one("SELECT * FROM evidence WHERE id = ?", (evidence_id,))
    if not row:
        raise HTTPException(status_code=404, detail="Evidence not found")
    map_item = get_map_or_404(row["map_id"])
    extracted = ""
    if Path(row["file_path"]).exists():
        extracted = Path(row["file_path"]).read_bytes()[:15000].decode("utf-8", errors="ignore")
    result = validator.validate(map_item, row["file_name"], row["claim"], extracted)
    with connect() as conn:
        conn.execute(
            """
            UPDATE evidence
            SET validation_status = ?, validation_score = ?, missing_items_json = ?,
                matched_items_json = ?, validator_notes = ?, next_action = ?
            WHERE id = ?
            """,
            (
                result["validation_status"],
                result["validation_score"],
                dumps(result["missing_items"]),
                dumps(result["matched_items"]),
                result["validator_notes"],
                result["next_action"],
                evidence_id,
            ),
        )
    append_audit_log(event_type="Evidence validated", entity_type="evidence", entity_id=evidence_id, performed_by="system", agent_name="Validator", new_value=result)
    return parse_evidence(fetch_one("SELECT * FROM evidence WHERE id = ?", (evidence_id,)))


@app.get("/api/evidence")
def list_evidence() -> list[dict[str, Any]]:
    return evidence_for_regulation()


@app.get("/api/evidence/files/{evidence_id}")
def evidence_file(evidence_id: str):
    row = fetch_one("SELECT * FROM evidence WHERE id = ?", (evidence_id,))
    if not row:
        raise HTTPException(status_code=404, detail="Evidence not found")
    path = Path(row["file_path"])
    if path.exists():
        return FileResponse(path, media_type=row["file_type"], filename=row["file_name"])
    return HTMLResponse(
        f"""
        <!doctype html>
        <html>
          <head><meta charset="utf-8" /><title>{row['file_name']}</title></head>
          <body style="font-family: Inter, Arial, sans-serif; margin: 40px;">
            <h1>{row['file_name']}</h1>
            <p><strong>MAP:</strong> {row['map_id']}</p>
            <p><strong>Status:</strong> {row['validation_status']} ({row['validation_score']}%)</p>
            <p><strong>Claim:</strong> {row['claim']}</p>
            <p><strong>Validator notes:</strong> {row['validator_notes']}</p>
          </body>
        </html>
        """
    )


@app.get("/api/evidence/{map_id}")
def evidence_for_map(map_id: str) -> list[dict[str, Any]]:
    rows = fetch_all("SELECT * FROM evidence WHERE map_id = ? ORDER BY uploaded_at DESC", (map_id,))
    return [parse_evidence(row) for row in rows]


@app.get("/api/audit/trail/{regulation_id}")
def audit_trail(regulation_id: str) -> dict[str, Any]:
    rows = fetch_all(
        """
        SELECT * FROM audit_logs
        WHERE entity_id = ? OR entity_id IN (SELECT id FROM maps WHERE regulation_id = ?)
        ORDER BY id ASC
        """,
        (regulation_id, regulation_id),
    )
    return {"chain": verify_chain(), "events": rows}


@app.get("/api/audit/trail")
def audit_trail_all() -> dict[str, Any]:
    return {"chain": verify_chain(), "events": fetch_all("SELECT * FROM audit_logs ORDER BY id ASC")}


@app.post("/api/audit/report/generate")
def generate_report(payload: ReportPayload) -> dict[str, Any]:
    regulation = get_regulation_or_404(payload.regulation_id) if payload.regulation_id else None
    maps = maps_for_regulation(payload.regulation_id)
    evidence = evidence_for_regulation(payload.regulation_id)
    conflicts = conflicts_for_regulation(payload.regulation_id)
    report = auditron.build_report(regulation, maps, evidence, conflicts, verify_chain())
    with connect() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO reports(
              id, report_type, regulation_id, title, status, readiness_score, html, payload_json
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                report["id"],
                payload.report_type,
                payload.regulation_id,
                report["regulation"],
                report["final_status"],
                report["audit_readiness_score"],
                report["html"],
                dumps(report),
            ),
        )
    append_audit_log(event_type="Audit report generated", entity_type="report", entity_id=report["id"], performed_by="system", agent_name="Auditron", new_value={"readiness": report["audit_readiness_score"]})
    return report


@app.get("/api/audit/reports")
def reports() -> list[dict[str, Any]]:
    rows = fetch_all("SELECT id, report_type, regulation_id, title, status, readiness_score, created_at FROM reports ORDER BY created_at DESC")
    if rows:
        return rows
    return [
        {"id": "APB-RBI-Q2-2026", "report_type": "RBI-ready Audit Pack", "title": "RBI-ready Audit Pack", "status": "Ready", "readiness_score": 87, "created_at": "2026-05-14"},
        {"id": "APB-SEBI-2026-CR", "report_type": "SEBI Cyber Resilience Report", "title": "SEBI Cyber Resilience Report", "status": "Ready", "readiness_score": 82, "created_at": "2026-05-14"},
        {"id": "APB-BOARD-Q2-2026", "report_type": "Internal Board Compliance Brief", "title": "Internal Board Compliance Brief", "status": "Generating", "readiness_score": 87, "created_at": "2026-05-14"},
    ]


@app.get("/api/audit/reports/{report_id}/html", response_class=HTMLResponse)
def report_html(report_id: str) -> str:
    row = fetch_one("SELECT html FROM reports WHERE id = ?", (report_id,))
    if not row:
        raise HTTPException(status_code=404, detail="Report not found. Generate it first.")
    return row["html"]


@app.get("/api/settings")
def settings() -> dict[str, Any]:
    return get_setting("governance", {})


@app.patch("/api/settings")
def update_settings(payload: SettingsPayload) -> dict[str, Any]:
    current = settings()
    patch = {k: v for k, v in payload.model_dump().items() if v is not None}
    current.update(patch)
    upsert_setting("governance", current)
    append_audit_log(event_type="Governance settings updated", entity_type="settings", entity_id="governance", performed_by="A. Iyer", agent_name="Auditron", new_value=patch)
    return current


@app.post("/api/demo/run")
def run_demo() -> dict[str, Any]:
    payload = IngestPayload(
        title="RBI Digital Lending Disclosure Amendment Demo",
        raw_text=(
            "Regulated entities shall ensure digital lending disclosures are provided before execution "
            "of the loan agreement. Digital KYC liveness checks shall be mandatory for high-risk customers. "
            "Records shall be retained for 10 years. Effective date 2026-06-30."
        ),
        source="RBI",
        effective_date="2026-06-30",
    )
    reg = ingest_regulation(payload)
    return process_regulation(reg["id"])
