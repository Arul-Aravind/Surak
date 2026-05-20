# CompliGenome AI

**From Regulation to Audit Proof.**

CompliGenome AI is a full-stack agentic regulatory compliance intelligence MVP for financial institutions. It monitors regulatory updates, turns legal text into Measurable Action Points, maps organizational impact, checks conflicts, simulates implementation risk, routes tasks, validates evidence, and generates audit-ready proof with a tamper-evident audit trail.

## What is included

- React + TypeScript frontend with command center, regulatory feed, agent pipeline, MAPs, Compliance Genome graph, conflicts, simulation, evidence validation, audit reports, and governance settings.
- FastAPI backend with SQLite persistence and file-backed evidence storage.
- Eight deterministic local agents: Sentinel, Lexis, Genome, Arbiter, Simula, Router, Validator, and Auditron.
- Hash-chained audit logs for tamper evidence.
- Sample Apex Bank data for RBI, SEBI, and MCA demo flows.
- Uploadable sample regulation and evidence files in `data/`.

## Run locally

Install frontend dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
python3 -m pip install -r backend/requirements.txt
```

Start the backend:

```bash
npm run dev:backend
```

Start the frontend in another terminal:

```bash
npm run dev:frontend
```

Open the app at `http://127.0.0.1:5173`.

## Main API endpoints

- `GET /api/dashboard`
- `GET /api/regulations`
- `POST /api/regulations/ingest`
- `POST /api/regulations/{id}/process`
- `GET /api/maps`
- `PATCH /api/maps/{id}/assign`
- `GET /api/genome/graph`
- `GET /api/conflicts`
- `POST /api/simulation/run`
- `POST /api/evidence/upload`
- `POST /api/audit/report/generate`
- `GET /api/audit/trail`

## Demo flow

1. Open Regulatory Feed and click **Run demo ingest**.
2. Sentinel detects a new RBI digital lending update.
3. Lexis generates MAPs.
4. Genome maps SOP, system, department, control, evidence, and owner impact.
5. Arbiter flags conflicts.
6. Simula calculates cost, penalty exposure, and timeline risk.
7. Router assigns MAPs.
8. Evidence Validation lets you upload sample evidence from `data/sample_evidence`.
9. Audit Reports generates a regulator-ready report and hash-chain proof.

## Safety posture

This MVP intentionally uses deterministic local agents instead of unsupervised legal automation. Critical decisions retain confidence scores, human-review flags, source clauses, evidence checklists, and immutable audit logs.
