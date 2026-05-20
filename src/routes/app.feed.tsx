import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Filter, Calendar, FileText, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Pill, sourceTone, urgencyTone, statusTone } from "@/components/Pill";
import { REGULATIONS } from "@/lib/mock-data";
import { API_BASE, fetchApi, postApi } from "@/lib/api";
import { downloadFromUrl } from "@/lib/actions";
import { Card, CardHead } from "./app.index";
import { toast } from "sonner";

export const Route = createFileRoute("/app/feed")({
  component: Feed,
});

const SOURCES = ["All", "RBI", "SEBI", "IRDAI", "MCA", "Gazette", "FATF", "Basel", "Court"];
const URGENCIES = ["All", "Critical", "High", "Medium", "Low"];

function Feed() {
  const [src, setSrc] = useState("All");
  const [urg, setUrg] = useState("All");
  const [selected, setSelected] = useState<(typeof REGULATIONS)[number] | null>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: regulations = REGULATIONS } = useQuery({
    queryKey: ["regulations"],
    queryFn: () => fetchApi("/regulations", REGULATIONS),
  });
  const runDemo = useMutation({
    mutationFn: () => postApi("/demo/run"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["regulations"] });
      queryClient.invalidateQueries({ queryKey: ["maps"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Demo ingest completed", {
        description: "Sentinel, Lexis, Genome, Arbiter, Simula, and Router ran.",
      });
    },
    onError: (error) =>
      toast.error("Demo ingest failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });
  const processRegulation = useMutation({
    mutationFn: (id: string) => postApi(`/regulations/${id}/process`),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["maps"] });
      queryClient.invalidateQueries({ queryKey: ["conflicts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Regulation processed", {
        description: "MAPs, conflicts, and simulation refreshed.",
      });
      navigate({ to: "/app/maps" });
    },
    onError: (error) =>
      toast.error("Processing failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });
  const downloadReport = useMutation({
    mutationFn: (id: string) =>
      postApi<any>("/audit/report/generate", {
        regulation_id: id,
        report_type: "Regulator-ready Compliance Report",
      }),
    onSuccess: (report) => {
      downloadFromUrl(`${report.id}.html`, `${API_BASE}/audit/reports/${report.id}/html`)
        .then(() => toast.success("Report generated", { description: report.final_status }))
        .catch((error) =>
          toast.error("Report download failed", {
            description: error instanceof Error ? error.message : "Try again.",
          }),
        );
    },
    onError: (error) =>
      toast.error("Report failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });

  const items = regulations.filter(
    (r) => (src === "All" || r.source === src) && (urg === "All" || r.urgency === urg),
  );

  return (
    <div>
      <PageHeader
        eyebrow="Regulatory Feed"
        title="Incoming Regulations · Live Ingest"
        subtitle="Sentinel monitors 247 sources continuously and streams new releases here for interpretation."
        actions={
          <>
            <Pill tone="primary" dot>
              Sentinel · monitoring
            </Pill>
            <button
              onClick={() => runDemo.mutate()}
              className="h-9 rounded-lg bg-primary text-primary-foreground px-3 text-xs font-semibold glow-primary disabled:opacity-60"
              disabled={runDemo.isPending}
            >
              {runDemo.isPending ? "Running agents..." : "Run demo ingest"}
            </button>
          </>
        }
      />

      <div className="glass rounded-xl p-3 mb-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Filter className="h-3.5 w-3.5" /> Filter
        </div>
        <FilterGroup label="Source" value={src} options={SOURCES} onChange={setSrc} />
        <FilterGroup label="Urgency" value={urg} options={URGENCIES} onChange={setUrg} />
        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5" /> Last 30 days
          <span className="text-foreground font-semibold ml-2">{items.length}</span> results
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_440px] gap-5">
        <div className="space-y-3">
          {items.map((r, i) => (
            <motion.button
              key={r.id}
              onClick={() => setSelected(r)}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className={`w-full text-left rounded-xl glass p-4 hover:border-white/20 hover:bg-white/5 transition group ${selected?.id === r.id ? "border-primary/40 bg-primary/5" : ""}`}
            >
              <div className="flex items-start gap-3">
                <div className="h-9 w-9 shrink-0 rounded-lg bg-white/5 border border-white/10 grid place-items-center">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                    <Pill tone={sourceTone(r.source)}>{r.source}</Pill>
                    <Pill tone="muted">{r.type}</Pill>
                    <Pill tone={urgencyTone(r.urgency)} dot>
                      {r.urgency}
                    </Pill>
                    <span className="text-[11px] text-muted-foreground font-mono ml-1">{r.id}</span>
                  </div>
                  <div className="font-display font-semibold tracking-tight">{r.title}</div>
                  <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed line-clamp-2">
                    {r.summary}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                    <span>
                      Effective <span className="text-foreground font-medium">{r.effective}</span>
                    </span>
                    <span>
                      Detected <span className="text-foreground font-medium">{r.detected}</span>
                    </span>
                    <span className="ml-auto">
                      <Pill tone={statusTone(r.status)}>{r.status}</Pill>
                    </span>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition" />
              </div>
            </motion.button>
          ))}
        </div>

        <div className="xl:sticky xl:top-20 h-fit">
          <Card>
            {selected ? (
              <RegulationDetail
                r={selected}
                processing={processRegulation.isPending}
                reporting={downloadReport.isPending}
                onOpen={() => processRegulation.mutate(selected.id)}
                onDownload={() => downloadReport.mutate(selected.id)}
              />
            ) : (
              <div className="text-center py-14 text-sm text-muted-foreground">
                <FileText className="h-10 w-10 mx-auto mb-3 opacity-30" />
                Select a regulation to view full interpretation, semantic diff and downstream MAPs.
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function FilterGroup({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground mr-1">
        {label}
      </span>
      {options.map((o) => (
        <button
          key={o}
          onClick={() => onChange(o)}
          className={`h-7 px-2.5 rounded-md text-[11px] font-medium transition ${value === o ? "bg-primary/15 text-primary border border-primary/30" : "text-muted-foreground hover:text-foreground border border-transparent hover:bg-white/5"}`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function RegulationDetail({
  r,
  onOpen,
  onDownload,
  processing,
  reporting,
}: {
  r: (typeof REGULATIONS)[number];
  onOpen: () => void;
  onDownload: () => void;
  processing: boolean;
  reporting: boolean;
}) {
  return (
    <div>
      <CardHead
        title={r.title}
        subtitle={`${r.id} · effective ${r.effective}`}
        right={
          <Pill tone={urgencyTone(r.urgency)} dot>
            {r.urgency}
          </Pill>
        }
      />
      <div className="flex flex-wrap gap-1.5 mt-3">
        <Pill tone={sourceTone(r.source)}>{r.source}</Pill>
        <Pill tone="muted">{r.type}</Pill>
        <Pill tone={statusTone(r.status)}>{r.status}</Pill>
      </div>

      <Section title="Executive Summary">
        <p>{r.summary}</p>
      </Section>

      <Section title="Semantic Diff (vs. prior text)">
        <pre className="font-mono text-[11px] whitespace-pre-wrap leading-relaxed text-foreground/80 bg-black/30 border border-white/8 rounded-lg p-3">
          {r.diff}
        </pre>
      </Section>

      <Section title="Downstream Pipeline">
        <ol className="space-y-1.5">
          {[
            "Sentinel · ingested",
            "Lexis · 14 MAPs generated · 94% conf.",
            "Genome · 6 SOPs · 3 systems impacted",
            "Arbiter · 1 conflict raised",
            "Simula · ₹2.4Cr exposure",
            "Router · 11 tasks assigned",
          ].map((s) => (
            <li key={s} className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              {s}
            </li>
          ))}
        </ol>
      </Section>

      <div className="mt-4 flex gap-2">
        <button
          onClick={onOpen}
          disabled={processing}
          className="flex-1 h-9 rounded-lg bg-primary text-primary-foreground text-xs font-semibold glow-primary disabled:opacity-60"
        >
          {processing ? "Processing..." : "Open in Command Center"}
        </button>
        <button
          onClick={onDownload}
          disabled={reporting}
          className="h-9 px-3 rounded-lg bg-white/5 border border-white/10 text-xs disabled:opacity-60"
        >
          {reporting ? "Generating..." : "Download PDF"}
        </button>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <div className="text-[10px] uppercase tracking-[0.18em] text-primary/80 mb-2">{title}</div>
      <div className="text-sm text-muted-foreground leading-relaxed">{children}</div>
    </div>
  );
}
