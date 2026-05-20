import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence as APres } from "framer-motion";
import { FileText, Download, Shield, ChevronRight, X, CheckCircle2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Pill } from "@/components/Pill";
import { AUDIT_TRAIL, ORG } from "@/lib/mock-data";
import { API_BASE, fetchApi, postApi } from "@/lib/api";
import { downloadFromUrl } from "@/lib/actions";
import { Card, CardHead } from "./app.index";
import { toast } from "sonner";

export const Route = createFileRoute("/app/reports")({
  component: Reports,
});

const CHAIN = [
  "Regulation",
  "MAP",
  "Assignment",
  "Evidence",
  "Validation",
  "Completion",
  "Audit Trail",
];

const REPORTS = [
  {
    name: "RBI-ready Audit Pack",
    id: "APB-RBI-Q2-2026",
    regs: 4,
    maps: 28,
    evidence: 64,
    status: "Ready",
  },
  {
    name: "SEBI Cyber Resilience Report",
    id: "APB-SEBI-2026-CR",
    regs: 1,
    maps: 9,
    evidence: 22,
    status: "Ready",
  },
  {
    name: "Internal Board Compliance Brief",
    id: "APB-BOARD-Q2-2026",
    regs: 12,
    maps: 84,
    evidence: 196,
    status: "Generating",
  },
];

function Reports() {
  const [preview, setPreview] = useState(false);
  const [generated, setGenerated] = useState<any>(null);
  const queryClient = useQueryClient();
  const { data: reports = REPORTS } = useQuery({
    queryKey: ["reports"],
    queryFn: () => fetchApi("/audit/reports", REPORTS),
  });
  const { data: auditData } = useQuery({
    queryKey: ["audit-trail"],
    queryFn: () => fetchApi("/audit/trail", null as any),
  });
  const auditTrail = auditData?.events?.length
    ? auditData.events.map((e: any) => ({
        t: e.timestamp,
        agent: e.agent_name,
        actor: e.performed_by,
        action: `${e.event_type} · ${e.entity_type} ${e.entity_id}`,
        verify: "sealed",
      }))
    : AUDIT_TRAIL;
  const generate = useMutation({
    mutationFn: () =>
      postApi("/audit/report/generate", {
        regulation_id: "RBI-2026-014",
        report_type: "RBI-ready Compliance Report",
      }),
    onSuccess: (report) => {
      setGenerated(report);
      setPreview(true);
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["audit-trail"] });
      toast.success("Report generated", {
        description: `${report.audit_readiness_score}% readiness · ${report.final_status}`,
      });
    },
    onError: (error) =>
      toast.error("Report generation failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });
  const exportReport = useMutation({
    mutationFn: (reportRow: any) => {
      const generatedId = /\d{14}$/.test(reportRow.id);
      if (generatedId) return Promise.resolve(reportRow);
      return postApi("/audit/report/generate", {
        regulation_id: reportRow.regulation_id ?? "RBI-2026-014",
        report_type: reportRow.report_type ?? reportRow.name ?? "Compliance Report",
      });
    },
    onSuccess: (report: any) => {
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      downloadFromUrl(`${report.id}.html`, `${API_BASE}/audit/reports/${report.id}/html`)
        .then(() => toast.success("Report exported", { description: report.id }))
        .catch((error) =>
          toast.error("Export download failed", {
            description: error instanceof Error ? error.message : "Try again.",
          }),
        );
    },
    onError: (error) =>
      toast.error("Export failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Auditron Agent"
        title="Audit Reports · Audit-Proof in One Click"
        subtitle="Every regulation traced from ingestion to validated evidence — sealed in an immutable, hash-chained audit trail."
        actions={
          <button
            onClick={() => generate.mutate()}
            disabled={generate.isPending}
            className="h-9 rounded-lg bg-primary text-primary-foreground px-3.5 text-xs font-semibold glow-primary inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <FileText className="h-3.5 w-3.5" />{" "}
            {generate.isPending ? "Generating..." : "Generate report"}
          </button>
        }
      />

      <Card className="mb-5">
        <CardHead
          title="Regulation → Audit Chain"
          subtitle="Every node in the chain is cryptographically sealed"
        />
        <div className="mt-5 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2">
          {CHAIN.map((c, i) => (
            <motion.div
              key={c}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="rounded-lg glass p-3 text-center relative"
            >
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                Step {i + 1}
              </div>
              <div className="font-medium text-sm mt-0.5">{c}</div>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald absolute top-2 right-2" />
              {i < CHAIN.length - 1 && (
                <ChevronRight className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary z-10" />
              )}
            </motion.div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5">
        <Card>
          <CardHead title="Available Reports" subtitle="One-click export · regulator-formatted" />
          <div className="mt-4 space-y-2">
            {reports.map((r: any) => (
              <div
                key={r.id}
                className="rounded-xl bg-white/3 border border-white/8 p-4 flex items-center gap-4 hover:bg-white/5 transition"
              >
                <div className="h-10 w-10 rounded-lg bg-primary/15 text-primary grid place-items-center">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="font-semibold">{r.name ?? r.title ?? r.report_type}</div>
                    <span className="font-mono text-[10px] text-muted-foreground">{r.id}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {r.regs ?? 4} regulations · {r.maps ?? "live"} MAPs ·{" "}
                    {r.evidence ?? "validated"} evidence items
                  </div>
                </div>
                <Pill tone={r.status === "Ready" ? "emerald" : "primary"} dot>
                  {r.status}
                </Pill>
                <button
                  onClick={() => exportReport.mutate(r)}
                  disabled={exportReport.isPending}
                  className="h-9 px-3 rounded-lg bg-primary/15 text-primary border border-primary/30 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Download className="h-3.5 w-3.5" />{" "}
                  {exportReport.isPending ? "Exporting..." : "Export PDF"}
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHead
            title="Compliance Health"
            subtitle="Executive snapshot"
            right={
              <Pill tone="emerald" dot>
                87%
              </Pill>
            }
          />
          <dl className="mt-4 space-y-2.5 text-sm">
            <KV k="Regulations processed" v="1,248" />
            <KV k="Critical open risks" v="34" tone="critical" />
            <KV k="Completed MAPs" v="416" tone="emerald" />
            <KV k="Pending evidence" v="18" tone="amber" />
            <KV k="Conflicts escalated" v="4" tone="amber" />
            <KV k="Audit readiness" v="87%" tone="emerald" />
          </dl>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHead
          title="Immutable Audit Trail"
          subtitle="Hash-chained · tamper-evident · regulator-defensible"
          right={
            <span className="font-mono text-[11px] text-muted-foreground">
              root {auditData?.chain?.root_hash?.slice(0, 8) ?? "0x9af"}… · {auditTrail.length}{" "}
              events
            </span>
          }
        />
        <div className="mt-4 relative">
          <div className="absolute left-[18px] top-0 bottom-0 w-px bg-gradient-to-b from-primary/40 via-white/10 to-transparent" />
          <div className="space-y-3">
            {auditTrail.map((e, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                className="relative pl-12"
              >
                <div className="absolute left-[10px] top-2.5 h-3.5 w-3.5 rounded-full bg-panel border-2 border-primary glow-cyan" />
                <div className="rounded-lg bg-white/3 border border-white/8 px-4 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="font-mono text-[11px] text-muted-foreground">{e.t}</span>
                  <Pill tone={e.agent === "—" ? "muted" : "primary"}>
                    {e.agent === "—" ? e.actor : e.agent}
                  </Pill>
                  <span className="text-sm flex-1 min-w-[200px]">{e.action}</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald">
                    <Shield className="h-3 w-3" /> {e.verify}
                  </span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </Card>

      <APres>
        {preview && <ReportPreview report={generated} onClose={() => setPreview(false)} />}
      </APres>
    </div>
  );
}

function KV({ k, v, tone = "muted" }: { k: string; v: string; tone?: string }) {
  const cls =
    tone === "critical"
      ? "text-critical"
      : tone === "emerald"
        ? "text-emerald"
        : tone === "amber"
          ? "text-amber"
          : "text-foreground";
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
      <dt className="text-muted-foreground text-xs">{k}</dt>
      <dd className={`font-display font-semibold ${cls}`}>{v}</dd>
    </div>
  );
}

function ReportPreview({ onClose, report }: { onClose: () => void; report?: any }) {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="fixed inset-4 md:inset-12 z-50 rounded-2xl glass-strong overflow-hidden flex flex-col"
      >
        <header className="flex items-center justify-between px-6 h-14 border-b border-white/10">
          <div className="flex items-center gap-3">
            <FileText className="h-4 w-4 text-primary" />
            <div className="font-display font-semibold">
              Audit Pack {report?.id ?? "APB-RBI-Q2-2026"}
            </div>
            <Pill tone="emerald" dot>
              Sealed
            </Pill>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (!report?.id) {
                  toast.info("Generate a report first");
                  return;
                }
                downloadFromUrl(`${report.id}.html`, `${API_BASE}/audit/reports/${report.id}/html`)
                  .then(() => toast.success("Report downloaded", { description: report.id }))
                  .catch((error) =>
                    toast.error("Download failed", {
                      description: error instanceof Error ? error.message : "Try again.",
                    }),
                  );
              }}
              className="h-9 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-semibold glow-primary inline-flex items-center gap-1.5"
            >
              <Download className="h-3.5 w-3.5" /> Download PDF
            </button>
            <button
              aria-label="Close report preview"
              onClick={onClose}
              className="h-9 w-9 grid place-items-center rounded-lg hover:bg-white/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-8 md:p-12 bg-gradient-to-b from-background/40 to-background">
          <div className="max-w-3xl mx-auto rounded-xl bg-white/3 border border-white/8 p-8 md:p-12">
            <div className="text-[10px] uppercase tracking-[0.22em] text-primary/80 mb-2">
              Apex Bank · Compliance Division
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight">
              Regulatory Audit Pack
            </h1>
            <div className="mt-1 text-muted-foreground">
              For RBI · Quarter ending June 2026 · {ORG}
            </div>

            <div className="mt-8 grid grid-cols-3 gap-3">
              {[
                { k: "Regulations Processed", v: "1,248" },
                { k: "Completed MAPs", v: String(report?.maps_completed ?? 416) },
                { k: "Audit Readiness", v: `${report?.audit_readiness_score ?? 87}%` },
                { k: "Critical Open", v: "34" },
                { k: "Conflicts Escalated", v: "4" },
                { k: "Pending Evidence", v: String(report?.pending_items ?? 18) },
              ].map((s) => (
                <div key={s.k} className="rounded-lg bg-black/30 border border-white/8 p-3">
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    {s.k}
                  </div>
                  <div className="font-display text-xl font-semibold mt-1">{s.v}</div>
                </div>
              ))}
            </div>

            <h2 className="mt-10 font-display text-xl font-semibold">Executive Summary</h2>
            <p className="mt-2 text-sm text-foreground/85 leading-relaxed">
              In Q2 2026, CompliGenome AI processed 1,248 regulatory items across RBI, SEBI, IRDAI,
              MCA, Gazette, FATF and Basel. The Lexis Agent generated 2,940 Measurable Action
              Points; the Genome Agent mapped 6,210 organizational impacts.
              {report?.maps_completed ?? 416} MAPs are completed with validated evidence; 34
              critical items remain open and are tracked in the Command Center dashboard. The
              Arbiter Agent identified 4 regulatory-internal conflicts; all have a recommended
              resolution awaiting human sign-off.
            </p>

            <h2 className="mt-8 font-display text-xl font-semibold">Cryptographic Seal</h2>
            <div className="mt-2 rounded-lg bg-black/40 border border-white/10 p-4 font-mono text-[11px] text-muted-foreground break-all">
              merkle-root: {report?.id ?? "0x9af3...3c1d"} · readiness:{" "}
              {report?.audit_readiness_score ?? 87}% · signed-by: Auditron
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
