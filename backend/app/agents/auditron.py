from __future__ import annotations

from datetime import datetime


def build_report(regulation: dict | None, maps: list[dict], evidence: list[dict], conflicts: list[dict], chain: dict) -> dict:
    total_maps = len(maps)
    completed = sum(1 for m in maps if m.get("status") == "Completed")
    valid_evidence = sum(1 for e in evidence if e.get("validation_status") == "Valid")
    failed = sum(1 for e in evidence if e.get("validation_status") == "Invalid")
    readiness = min(98, 62 + valid_evidence * 5 + completed * 3 - len(conflicts) * 4 - failed * 6)
    reg_title = regulation["title"] if regulation else "Enterprise Compliance Portfolio"
    report_id = f"APB-{(regulation or {}).get('source', 'BOARD')}-{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
    html = f"""
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>{report_id}</title>
        <style>
          body {{ font-family: Inter, Arial, sans-serif; margin: 40px; color: #172033; }}
          h1 {{ margin-bottom: 4px; }}
          .muted {{ color: #667085; }}
          .grid {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 28px 0; }}
          .card {{ border: 1px solid #d0d5dd; border-radius: 10px; padding: 14px; }}
          .label {{ font-size: 11px; color: #667085; text-transform: uppercase; letter-spacing: .08em; }}
          .value {{ font-size: 24px; font-weight: 700; margin-top: 4px; }}
          table {{ width: 100%; border-collapse: collapse; margin-top: 16px; }}
          td, th {{ border-bottom: 1px solid #eaecf0; text-align: left; padding: 10px; font-size: 13px; }}
          .seal {{ font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background: #f2f4f7; padding: 12px; border-radius: 8px; word-break: break-all; }}
        </style>
      </head>
      <body>
        <div class="muted">Apex Bank Compliance Division</div>
        <h1>Regulatory Audit Pack</h1>
        <div class="muted">{reg_title} · generated {datetime.utcnow().isoformat(timespec='seconds')}Z</div>
        <div class="grid">
          <div class="card"><div class="label">MAPs generated</div><div class="value">{total_maps}</div></div>
          <div class="card"><div class="label">MAPs completed</div><div class="value">{completed}</div></div>
          <div class="card"><div class="label">Evidence valid</div><div class="value">{valid_evidence}</div></div>
          <div class="card"><div class="label">Readiness</div><div class="value">{readiness}%</div></div>
        </div>
        <h2>Traceability Chain</h2>
        <p>Regulation → MAP → Assignment → Evidence → Validation → Completion → Audit Trail.</p>
        <h2>Open Conflicts</h2>
        <table><thead><tr><th>ID</th><th>Status</th><th>Recommendation</th></tr></thead><tbody>
          {''.join(f'<tr><td>{c["id"]}</td><td>{c["status"]}</td><td>{c["recommendation"]}</td></tr>' for c in conflicts) or '<tr><td colspan="3">No open conflicts.</td></tr>'}
        </tbody></table>
        <h2>Cryptographic Seal</h2>
        <div class="seal">root-hash: {chain.get('root_hash', 'pending')} · events: {chain.get('events', 0)} · chain-valid: {chain.get('valid')}</div>
      </body>
    </html>
    """
    return {
        "id": report_id,
        "report_type": f"{(regulation or {}).get('source', 'Board')}-ready Compliance Report",
        "regulation": reg_title,
        "maps_generated": total_maps,
        "maps_completed": completed,
        "evidence_validated": valid_evidence,
        "pending_items": max(0, total_maps - completed),
        "audit_readiness_score": readiness,
        "final_status": "Compliant" if readiness >= 90 else "Substantially Compliant" if readiness >= 75 else "Action Required",
        "html": html,
    }
