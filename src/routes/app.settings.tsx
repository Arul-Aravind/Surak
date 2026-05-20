import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Radio, Users, Brain, Network, ShieldCheck, FileDown, Lock } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Pill } from "@/components/Pill";
import { fetchApi, patchApi } from "@/lib/api";
import { Card, CardHead } from "./app.index";
import { toast } from "sonner";

export const Route = createFileRoute("/app/settings")({
  component: Settings,
});

function Settings() {
  const queryClient = useQueryClient();
  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => fetchApi("/settings", null as any),
  });
  const [mode, setMode] = useState<"Conservative" | "Balanced" | "Aggressive">("Balanced");
  const [conf, setConf] = useState(85);
  const [strictness, setStrictness] = useState(70);
  const save = useMutation({
    mutationFn: () =>
      patchApi("/settings", {
        confidence_threshold: conf,
        evidence_strictness: strictness >= 80 ? "Strict" : strictness >= 65 ? "High" : "Balanced",
        critical_human_approval: mode !== "Aggressive",
        retention_years: 10,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Governance settings deployed");
    },
    onError: (error) =>
      toast.error("Settings save failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });

  const resetFromServer = () => {
    setMode("Balanced");
    setConf(settings?.confidence_threshold ?? 85);
    setStrictness(
      settings?.evidence_strictness === "Strict"
        ? 85
        : settings?.evidence_strictness === "High"
          ? 70
          : 70,
    );
    toast.info("Unsaved settings discarded");
  };

  useEffect(() => {
    if (!settings) return;
    if (typeof settings.confidence_threshold === "number") setConf(settings.confidence_threshold);
    if (settings.evidence_strictness === "Strict") setStrictness(85);
    if (settings.evidence_strictness === "High") setStrictness(70);
  }, [settings]);

  return (
    <div>
      <PageHeader
        eyebrow="Governance"
        title="Settings · How CompliGenome Behaves"
        subtitle="Configure source monitoring, automation thresholds, escalation rules and access — your guardrails for the AI."
        actions={
          <Pill tone="primary" dot>
            Governance API connected
          </Pill>
        }
      />

      {}
      <Card className="mb-5">
        <CardHead
          title="Governance Mode"
          subtitle="Single dial that tunes automation across every agent"
        />
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
          {(["Conservative", "Balanced", "Aggressive"] as const).map((m) => {
            const active = mode === m;
            const desc =
              m === "Conservative"
                ? "Every action gated by human approval. Best for highly regulated divisions."
                : m === "Balanced"
                  ? "Auto-resolve high-confidence items; humans review the rest. Recommended."
                  : "Maximum autonomy. AI auto-applies all decisions above the confidence threshold.";
            return (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`text-left rounded-xl p-4 border transition relative overflow-hidden ${active ? "border-primary/40 bg-primary/10 glow-cyan" : "border-white/10 bg-white/3 hover:bg-white/5"}`}
              >
                {active && (
                  <div className="absolute top-3 right-3 h-2 w-2 rounded-full bg-primary pulse-dot" />
                )}
                <div className={`font-display font-semibold ${active ? "text-primary" : ""}`}>
                  {m}
                </div>
                <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{desc}</p>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHead
            title="Source Monitoring"
            subtitle="Which regulators Sentinel watches"
            right={<Radio className="h-4 w-4 text-muted-foreground" />}
          />
          <div className="mt-4 space-y-2">
            {[
              { s: "RBI · Reserve Bank of India", on: true, freq: "5 min" },
              { s: "SEBI · Securities Board", on: true, freq: "5 min" },
              { s: "IRDAI · Insurance Authority", on: true, freq: "15 min" },
              { s: "MCA · Corporate Affairs", on: true, freq: "30 min" },
              { s: "Gazette of India", on: true, freq: "30 min" },
              { s: "FATF · Advisories", on: true, freq: "Daily" },
              { s: "Basel Committee", on: true, freq: "Daily" },
              { s: "Supreme Court · Judgments", on: false, freq: "Daily" },
            ].map((row) => (
              <SourceRow key={row.s} {...row} />
            ))}
          </div>
        </Card>

        <Card>
          <CardHead
            title="Automation Thresholds"
            subtitle="Where AI acts vs. asks"
            right={<Brain className="h-4 w-4 text-muted-foreground" />}
          />
          <div className="mt-5 space-y-6">
            <Slider
              label="Confidence threshold for auto-resolution"
              value={conf}
              onChange={setConf}
              hint={`At or above ${conf}% confidence, Arbiter resolves conflicts without human review.`}
            />
            <Slider
              label="Evidence validation strictness"
              value={strictness}
              onChange={setStrictness}
              hint={`Validator marks items partially-valid when match score is below ${strictness}%.`}
            />
          </div>
        </Card>

        <Card>
          <CardHead
            title="Department Routing Rules"
            subtitle="Which department owns which regulator by default"
            right={<Network className="h-4 w-4 text-muted-foreground" />}
          />
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            {[
              ["RBI", "Compliance + Operations"],
              ["SEBI", "Legal + IT"],
              ["IRDAI", "Product + Compliance"],
              ["MCA", "Legal + CS"],
              ["FATF", "Risk + AML"],
              ["Basel", "Risk + Finance"],
              ["Gazette", "Legal"],
              ["Court", "Legal + Operations"],
            ].map(([k, v]) => (
              <div
                key={k}
                className="rounded-lg bg-white/3 border border-white/8 px-3 py-2 flex items-center justify-between"
              >
                <span className="font-mono text-xs text-primary">{k}</span>
                <span className="text-xs text-foreground/80">{v}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHead
            title="Human Escalation Rules"
            subtitle="When AI must hand off to a person"
            right={<Users className="h-4 w-4 text-muted-foreground" />}
          />
          <div className="mt-4 space-y-2 text-sm">
            {[
              "Conflict with case-law precedent",
              "Penalty exposure > ₹1 Cr",
              "Confidence below 80%",
              "Cross-regulator collision",
              "Evidence rejected twice",
            ].map((r) => (
              <label
                key={r}
                className="flex items-center gap-2.5 rounded-lg bg-white/3 border border-white/8 px-3 py-2.5 cursor-pointer hover:bg-white/5"
              >
                <input type="checkbox" defaultChecked className="accent-primary" />
                <span>{r}</span>
              </label>
            ))}
          </div>
        </Card>

        <Card>
          <CardHead
            title="Audit Export Formats"
            subtitle="What Auditron generates"
            right={<FileDown className="h-4 w-4 text-muted-foreground" />}
          />
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[
              "RBI XBRL pack",
              "SEBI Cyber template",
              "IRDAI quarterly",
              "Internal board brief",
              "Signed PDF + Merkle root",
              "JSON event stream",
            ].map((f) => (
              <div
                key={f}
                className="rounded-lg bg-white/3 border border-white/8 px-3 py-2.5 text-sm flex items-center justify-between"
              >
                {f}
                <span className="h-1.5 w-1.5 rounded-full bg-emerald pulse-dot" />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHead
            title="Role-Based Access Control"
            subtitle="Who can do what"
            right={<Lock className="h-4 w-4 text-muted-foreground" />}
          />
          <div className="mt-4 space-y-2 text-sm">
            {[
              { role: "Chief Compliance Officer", scope: "Full · approve · publish" },
              { role: "Compliance Manager", scope: "Edit · escalate · sign-off" },
              { role: "Department Owner", scope: "MAPs · evidence upload" },
              { role: "Auditor (read-only)", scope: "Reports · trail" },
              { role: "Board", scope: "Board briefs · seal verification" },
            ].map((r) => (
              <div
                key={r.role}
                className="rounded-lg bg-white/3 border border-white/8 px-3 py-2.5 flex items-center justify-between"
              >
                <span>{r.role}</span>
                <span className="text-xs text-muted-foreground">{r.scope}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <button
          onClick={resetFromServer}
          className="h-10 px-4 rounded-lg bg-white/5 border border-white/10 text-sm"
        >
          Discard
        </button>
        <button
          onClick={() => save.mutate()}
          disabled={save.isPending}
          className="h-10 px-5 rounded-lg bg-primary text-primary-foreground text-sm font-semibold glow-primary inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          <ShieldCheck className="h-4 w-4" /> {save.isPending ? "Saving..." : "Save & deploy"}
        </button>
      </div>
    </div>
  );
}

function SourceRow({ s, on, freq }: { s: string; on: boolean; freq: string }) {
  const [v, setV] = useState(on);
  return (
    <div className="flex items-center justify-between rounded-lg bg-white/3 border border-white/8 px-3 py-2.5">
      <div>
        <div className="text-sm">{s}</div>
        <div className="text-[10px] text-muted-foreground">Polling every {freq}</div>
      </div>
      <button
        aria-label={`Toggle ${s}`}
        onClick={() => setV(!v)}
        className={`relative h-5 w-9 rounded-full transition ${v ? "bg-primary glow-cyan" : "bg-white/15"}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-foreground transition-all ${v ? "left-[18px]" : "left-0.5"}`}
        />
      </button>
    </div>
  );
}

function Slider({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  hint: string;
}) {
  return (
    <div>
      <div className="flex justify-between mb-2">
        <label className="text-sm">{label}</label>
        <span className="font-mono text-sm text-primary">{value}%</span>
      </div>
      <input
        type="range"
        min={50}
        max={99}
        value={value}
        onChange={(e) => onChange(+e.target.value)}
        className="w-full accent-primary h-1.5"
      />
      <p className="text-xs text-muted-foreground mt-1.5">{hint}</p>
    </div>
  );
}
