import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Scale, AlertTriangle, BookOpen, ArrowRight, ShieldAlert, UserCheck } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Pill, statusTone } from "@/components/Pill";
import { CONFLICTS } from "@/lib/mock-data";
import { fetchApi, patchApi } from "@/lib/api";
import { toast } from "sonner";

export const Route = createFileRoute("/app/conflicts")({
  component: Conflicts,
});

function Conflicts() {
  const queryClient = useQueryClient();
  const { data: conflicts = CONFLICTS } = useQuery({
    queryKey: ["conflicts"],
    queryFn: () => fetchApi("/conflicts", CONFLICTS),
  });
  const updateConflict = useMutation({
    mutationFn: ({
      id,
      status,
      recommendation,
    }: {
      id: string;
      status: string;
      recommendation?: string;
    }) => patchApi(`/conflicts/${id}/status`, { status, recommendation }),
    onSuccess: (updated: any) => {
      queryClient.invalidateQueries({ queryKey: ["conflicts"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Conflict updated", { description: `${updated.id} · ${updated.status}` });
    },
    onError: (error) =>
      toast.error("Conflict update failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Arbiter Agent · Legal Reasoning"
        title="Conflict Resolution"
        subtitle="Arbiter detects collisions between new regulation, prior rules, internal SOPs and case-law precedent. AI proposes a resolution; humans approve."
        actions={
          <Pill tone="amber" dot>
            {conflicts.length} open conflicts
          </Pill>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {conflicts.map((c, i) => (
          <motion.article
            key={c.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="rounded-2xl glass-strong overflow-hidden border-l-2 border-critical/60"
          >
            <header className="flex items-center justify-between px-5 py-3 border-b border-white/8 bg-critical/5">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-critical" />
                <span className="font-mono text-xs text-critical">CONFLICT · {c.id}</span>
              </div>
              <Pill tone={statusTone(c.status)} dot>
                {c.status}
              </Pill>
            </header>

            <div className="p-5 space-y-4">
              <Side
                tone="critical"
                icon={<AlertTriangle className="h-3.5 w-3.5" />}
                label="New Rule"
                text={c.newRule}
              />
              <Side
                tone="amber"
                icon={<BookOpen className="h-3.5 w-3.5" />}
                label="Existing SOP / Prior Rule"
                text={c.existing}
              />
              <Side
                tone="muted"
                icon={<ShieldAlert className="h-3.5 w-3.5" />}
                label="Precedent · Case Reference"
                text={c.precedent}
              />

              <div className="rounded-xl bg-gradient-to-br from-primary/10 to-accent/5 border border-primary/25 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-primary">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary pulse-dot" /> Arbiter
                    Recommendation
                  </div>
                  <div className="text-xs">
                    <span className="text-muted-foreground">Confidence</span>{" "}
                    <span className="font-mono font-semibold text-primary">{c.confidence}%</span>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-foreground/90">{c.recommendation}</p>
                <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
                  <UserCheck className="h-3 w-3" /> Escalate to{" "}
                  <span className="text-foreground font-medium">{c.route}</span>
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => updateConflict.mutate({ id: c.id, status: "AI Resolved" })}
                  disabled={updateConflict.isPending}
                  className="flex-1 h-10 rounded-lg bg-primary text-primary-foreground text-sm font-semibold glow-primary disabled:opacity-60"
                >
                  Approve resolution <ArrowRight className="inline h-3.5 w-3.5 ml-1" />
                </button>
                <button
                  onClick={() => {
                    const recommendation = window.prompt(
                      "Edit Arbiter recommendation:",
                      c.recommendation,
                    );
                    if (recommendation?.trim())
                      updateConflict.mutate({
                        id: c.id,
                        status: "Human Review",
                        recommendation: recommendation.trim(),
                      });
                  }}
                  disabled={updateConflict.isPending}
                  className="h-10 px-4 rounded-lg bg-white/5 border border-white/10 text-sm disabled:opacity-60"
                >
                  Modify
                </button>
                <button
                  onClick={() => updateConflict.mutate({ id: c.id, status: "Rejected" })}
                  disabled={updateConflict.isPending}
                  className="h-10 px-4 rounded-lg bg-critical/10 border border-critical/30 text-critical text-sm disabled:opacity-60"
                >
                  Reject
                </button>
              </div>
            </div>
          </motion.article>
        ))}
      </div>
    </div>
  );
}

function Side({
  tone,
  icon,
  label,
  text,
}: {
  tone: "critical" | "amber" | "muted";
  icon: React.ReactNode;
  label: string;
  text: string;
}) {
  const cls =
    tone === "critical"
      ? "border-critical/30 bg-critical/8 text-critical"
      : tone === "amber"
        ? "border-amber/30 bg-amber/8 text-amber"
        : "border-white/8 bg-white/3 text-muted-foreground";
  return (
    <div>
      <div
        className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] uppercase tracking-wider mb-1.5 ${cls}`}
      >
        {icon}
        {label}
      </div>
      <p className="text-sm text-foreground/90 leading-relaxed">{text}</p>
    </div>
  );
}
