from __future__ import annotations

from .agents import arbiter, lexis, simula, validator
from .database import connect, dumps, loads, upsert_setting
from .services.audit import append_audit_log


SAMPLE_REGULATIONS = [
    {
        "id": "RBI-2026-014",
        "source": "RBI",
        "title": "RBI Digital KYC Amendment 2026",
        "type": "Master Direction",
        "published_date": "2026-05-14",
        "detected_date": "2026-05-14",
        "effective_date": "2026-06-30",
        "url": "https://www.rbi.org.in/",
        "document_hash": "seed-rbi-kyc-2026",
        "urgency": "Critical",
        "status": "MAPs Generated",
        "raw_text": (
            "Regulated entities shall ensure that all digital lending disclosures are provided "
            "to borrowers before execution of the loan agreement. Digital KYC workflows shall "
            "include liveness verification for high-risk customers. Customer due diligence "
            "records shall be retained for 10 years. Effective date 2026-06-30."
        ),
        "summary": "Updates requirements for digital lending disclosures, customer due diligence, liveness checks, and KYC record retention.",
        "diff": "Adds §3.4 liveness; modifies §5.2 retention 8y → 10y; requires pre-agreement borrower disclosure.",
        "metadata": {"seed": True},
    },
    {
        "id": "SEBI-2026-009",
        "source": "SEBI",
        "title": "SEBI Cyber Resilience Framework Update",
        "type": "Circular",
        "published_date": "2026-05-12",
        "detected_date": "2026-05-12",
        "effective_date": "2026-07-15",
        "url": "https://www.sebi.gov.in/",
        "document_hash": "seed-sebi-cyber-2026",
        "urgency": "Critical",
        "status": "Conflict Detected",
        "raw_text": (
            "Market infrastructure institutions and intermediaries shall report cyber incidents "
            "within 6 hours. Existing cyber crisis procedures must be board approved and tested "
            "through semi-annual red team drills. Effective date 2026-07-15."
        ),
        "summary": "Reduces cyber incident reporting window from 24h to 6h and mandates a board-approved crisis playbook.",
        "diff": "§4.1 reporting 24h → 6h; new §4.3 board sign-off; semi-annual red team drills.",
        "metadata": {"seed": True},
    },
    {
        "id": "MCA-2026-031",
        "source": "MCA",
        "title": "MCA Beneficial Ownership Reporting Amendment",
        "type": "Amendment",
        "published_date": "2026-05-09",
        "detected_date": "2026-05-09",
        "effective_date": "2026-06-30",
        "url": "https://www.mca.gov.in/",
        "document_hash": "seed-mca-sbo-2026",
        "urgency": "High",
        "status": "Routing Tasks",
        "raw_text": "Significant beneficial ownership threshold lowered to 8 percent and BEN-2A filing required within 15 days of material change.",
        "summary": "Lowers SBO threshold and shortens disclosure window for beneficial ownership reporting.",
        "diff": "Threshold 10% → 8%; filing window 30d → 15d; new BEN-2A evidence expected.",
        "metadata": {"seed": True},
    },
]


SOPS = [
    ("SOP-001", "Customer Onboarding SOP", "Operations", "v3", "Current SOP allows KYC record retention for 8 years and disclosure after loan approval.", "P. Mehta", "Under Review", "2026-05-01"),
    ("SOP-002", "Digital KYC SOP", "Operations", "v2", "Digital verification requires PAN and Aadhaar checks. Liveness is optional for high-risk customers.", "P. Mehta", "Live", "2026-04-12"),
    ("SOP-003", "Cyber Incident SOP", "IT", "v5", "Cyber incidents are triaged within 4 hours and reported to regulators within 24 hours.", "V. Joshi", "Conflict", "2026-03-20"),
    ("SOP-004", "Loan Disclosure SOP", "Product", "v6", "Borrower disclosures are presented after loan approval and before disbursement.", "A. Khan", "Under Review", "2026-04-30"),
    ("SOP-005", "AML Transaction Monitoring SOP", "Risk", "v6", "AML monitoring thresholds and PEP review cadence are risk based.", "N. Rao", "Live", "2026-04-08"),
]


SYSTEMS = [
    ("SYS-001", "CRM", "Operations", "P. Mehta", "High", "Customer profile, consent, and recovery notice evidence."),
    ("SYS-002", "Loan Origination System", "Product", "A. Khan", "Critical", "Loan workflow, disclosure checkpoints, and agreement execution."),
    ("SYS-003", "KYC Engine", "Operations", "P. Mehta", "Critical", "Identity verification, liveness checks, and CDD evidence."),
    ("SYS-004", "Document Management System", "Compliance", "S. Iyer", "High", "Policy, SOP, board minutes, and immutable evidence repository."),
    ("SYS-005", "Incident Reporting Portal", "IT", "V. Joshi", "Critical", "Cyber incident workflow and regulator notification queue."),
]


CONTROLS = [
    ("C-204", "Liveness Verification Control", "Operations", "SYS-003", "Requires liveness verification for high-risk customer onboarding."),
    ("C-117", "Borrower Disclosure Control", "Product", "SYS-002", "Blocks agreement execution until borrower disclosure acknowledgement."),
    ("C-301", "Regulator Notification Control", "IT", "SYS-005", "Tracks incident reporting SLA and escalation evidence."),
    ("C-414", "Evidence Retention Control", "Compliance", "SYS-004", "Enforces retention and retrieval checks for audit artifacts."),
]


def _insert_regulation(conn, reg: dict) -> None:
    conn.execute(
        """
        INSERT OR IGNORE INTO regulations(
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


def _insert_map(conn, map_item: dict) -> None:
    conn.execute(
        """
        INSERT OR IGNORE INTO maps(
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


def _insert_conflict(conn, conflict: dict) -> None:
    conn.execute(
        """
        INSERT OR IGNORE INTO conflicts(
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


def seed_if_empty() -> None:
    with connect() as conn:
        count = conn.execute("SELECT COUNT(*) AS c FROM regulations").fetchone()["c"]
        if count:
            return

        for reg in SAMPLE_REGULATIONS:
            _insert_regulation(conn, reg)

        conn.executemany("INSERT OR IGNORE INTO sops VALUES (?, ?, ?, ?, ?, ?, ?, ?)", SOPS)
        conn.executemany("INSERT OR IGNORE INTO systems VALUES (?, ?, ?, ?, ?, ?)", SYSTEMS)
        conn.executemany("INSERT OR IGNORE INTO controls VALUES (?, ?, ?, ?, ?)", CONTROLS)

        generated_maps: list[dict] = []
        for reg in SAMPLE_REGULATIONS:
            maps = lexis.generate_maps(reg)
            generated_maps.extend(maps)
            for map_item in maps:
                _insert_map(conn, map_item)
            for conflict in arbiter.detect_conflicts(reg, maps):
                _insert_conflict(conn, conflict)
            simulation = simula.run_simulation(reg, maps)
            conn.execute(
                "INSERT OR REPLACE INTO simulations(regulation_id, payload_json) VALUES (?, ?)",
                (reg["id"], dumps(simulation)),
            )

        sample_map = next(m for m in generated_maps if "KYC Verification" in m["title"])
        sample_validation = validator.validate(
            sample_map,
            "Updated_KYC_SOP.pdf",
            "Digital KYC SOP updated to v4 with liveness checks and approval.",
            "SOP procedure liveness retention approved",
        )
        conn.execute(
            """
            INSERT OR IGNORE INTO evidence(
              id, map_id, uploaded_by, file_name, file_path, file_type, file_size, claim,
              validation_status, validation_score, missing_items_json, matched_items_json,
              validator_notes, next_action
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                "EV-882",
                sample_map["id"],
                "P. Mehta",
                "Updated_KYC_SOP.pdf",
                "seed://Updated_KYC_SOP.pdf",
                "application/pdf",
                2457600,
                "Digital KYC SOP updated to v4 with liveness checks.",
                sample_validation["validation_status"],
                sample_validation["validation_score"],
                dumps(sample_validation["missing_items"]),
                dumps(sample_validation["matched_items"]),
                sample_validation["validator_notes"],
                sample_validation["next_action"],
            ),
        )

    upsert_setting(
        "governance",
        {
            "confidence_threshold": 82,
            "evidence_strictness": "High",
            "critical_human_approval": True,
            "retention_years": 10,
            "source_monitoring": ["RBI", "SEBI", "IRDAI", "MCA", "Gazette", "FATF", "Basel", "Court"],
        },
    )

    append_audit_log(
        event_type="System seeded",
        entity_type="workspace",
        entity_id="Apex Bank",
        performed_by="system",
        agent_name="Auditron",
        new_value={"regulations": len(SAMPLE_REGULATIONS), "maps": "generated"},
    )
    append_audit_log(
        event_type="Regulation ingested",
        entity_type="regulation",
        entity_id="RBI-2026-014",
        performed_by="system",
        agent_name="Sentinel",
        new_value={"status": "MAPs Generated"},
    )
    append_audit_log(
        event_type="Evidence validated",
        entity_type="evidence",
        entity_id="EV-882",
        performed_by="system",
        agent_name="Validator",
        new_value={"status": sample_validation["validation_status"], "score": sample_validation["validation_score"]},
    )
