import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { X, Clock, User, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Pill, statusTone, urgencyTone } from "@/components/Pill";
import { MAPS } from "@/lib/mock-data";
import { fetchApi, patchApi } from "@/lib/api";
import { Card, CardHead } from "./app.index";
import { toast } from "sonner";

export const Route = createFileRoute("/app/maps")({
  component: MapsPage,
});

const STATUSES = [
  "Drafted",
  "Assigned",
  "In Progress",
  "Evidence Pending",
  "Validation Failed",
  "Completed",
];
const RISKS = ["All", "Critical", "High", "Medium"];

function daysUntil(d: string) {
  const days = Math.ceil((+new Date(d) - +new Date("2026-05-16")) / 86400000);
  return days;
}

function MapsPage() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<"table" | "kanban">("kanban");
  const [risk, setRisk] = useState("All");
  const { data: maps = MAPS } = useQuery({
    queryKey: ["maps"],
    queryFn: () => fetchApi("/maps", MAPS),
  });
  const [open, setOpen] = useState<(typeof MAPS)[number] | null>(null);
  const reassign = useMutation({
    mutationFn: ({ id, owner }: { id: string; owner: string }) =>
      patchApi(`/maps/${id}/assign`, { owner, status: "Assigned" }),
    onSuccess: (updated: any) => {
      queryClient.invalidateQueries({ queryKey: ["maps"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setOpen(updated);
      toast.success("MAP reassigned", {
        description: `${updated.id} is now owned by ${updated.owner}.`,
      });
    },
    onError: (error) =>
      toast.error("Reassign failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });

  const items = useMemo(() => maps.filter((m) => risk === "All" || m.risk === risk), [maps, risk]);

  return (
    <div>
      <PageHeader
        eyebrow="Measurable Action Points"
        title="MAPs · Regulation Turned Into Action"
        subtitle="Every regulatory clause decomposed into owned, deadlined, evidence-backed tasks."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-white/10 p-0.5 text-xs">
              {(["kanban", "table"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`h-7 px-3 rounded-md font-medium capitalize transition ${view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {v}
                </button>
              ))}
            </div>
            <div className="flex rounded-lg border border-white/10 p-0.5 text-xs">
              {RISKS.map((r) => (
                <button
                  key={r}
                  onClick={() => setRisk(r)}
                  className={`h-7 px-2.5 rounded-md font-medium transition ${risk === r ? "bg-white/10 text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        }
      />

      {view === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4">
          {STATUSES.map((s) => {
            const col = items.filter((m) => m.status === s);
            return (
              <div key={s} className="rounded-xl bg-white/3 border border-white/8 p-3">
                <div className="flex items-center justify-between mb-3">
                  <Pill tone={statusTone(s)}>{s}</Pill>
                  <span className="text-xs text-muted-foreground font-mono">{col.length}</span>
                </div>
                <div className="space-y-2">
                  {col.map((m) => (
                    <motion.button
                      key={m.id}
                      onClick={() => setOpen(m)}
                      whileHover={{ y: -2 }}
                      className="w-full text-left rounded-lg glass p-3 hover:border-white/20 transition block"
                    >
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <Pill tone={urgencyTone(m.risk)} dot>
                          {m.risk}
                        </Pill>
                        <span className="text-[10px] text-muted-foreground font-mono ml-auto">
                          {m.id}
                        </span>
                      </div>
                      <div className="text-sm font-medium leading-snug">{m.title}</div>
                      <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {m.owner}
                        </span>
                        <DeadlinePill date={m.deadline} />
                      </div>
                    </motion.button>
                  ))}
                  {col.length === 0 && (
                    <div className="text-[11px] text-muted-foreground py-6 text-center">
                      No items
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-white/8">
                  {["MAP", "Action", "Source", "Dept", "Owner", "Deadline", "Risk", "Status"].map(
                    (h) => (
                      <th key={h} className="text-left font-medium px-4 py-3">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {items.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => setOpen(m)}
                    className="border-b border-white/5 hover:bg-white/3 cursor-pointer transition"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{m.id}</td>
                    <td className="px-4 py-3 font-medium">{m.title}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground font-mono">
                      {m.source}
                    </td>
                    <td className="px-4 py-3 text-xs">{m.dept}</td>
                    <td className="px-4 py-3 text-xs">{m.owner}</td>
                    <td className="px-4 py-3">
                      <DeadlinePill date={m.deadline} />
                    </td>
                    <td className="px-4 py-3">
                      <Pill tone={urgencyTone(m.risk)} dot>
                        {m.risk}
                      </Pill>
                    </td>
                    <td className="px-4 py-3">
                      <Pill tone={statusTone(m.status)}>{m.status}</Pill>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <AnimatePresence>
        {open && (
          <MapDrawer
            m={open}
            onClose={() => setOpen(null)}
            onUploadEvidence={() => {
              window.location.href = `/app/evidence?map_id=${encodeURIComponent(open.id)}`;
            }}
            onReassign={() => {
              const owner = window.prompt("Assign this MAP to:", open.owner);
              if (owner?.trim()) reassign.mutate({ id: open.id, owner: owner.trim() });
            }}
            reassigning={reassign.isPending}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function DeadlinePill({ date }: { date: string }) {
  const d = daysUntil(date);
  const tone = d <= 7 ? "critical" : d <= 21 ? "amber" : "muted";
  return (
    <span className="inline-flex items-center gap-1 text-[11px]">
      <Clock className="h-3 w-3" />
      <span
        className={
          tone === "critical"
            ? "text-critical font-semibold"
            : tone === "amber"
              ? "text-amber"
              : "text-muted-foreground"
        }
      >
        {d > 0 ? `${d}d left` : "overdue"}
      </span>
    </span>
  );
}

function MapDrawer({
  m,
  onClose,
  onUploadEvidence,
  onReassign,
  reassigning,
}: {
  m: (typeof MAPS)[number];
  onClose: () => void;
  onUploadEvidence: () => void;
  onReassign: () => void;
  reassigning: boolean;
}) {
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
      />
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 28, stiffness: 240 }}
        className="fixed top-0 right-0 bottom-0 w-full max-w-[520px] glass-strong border-l border-white/10 z-50 p-6 overflow-y-auto scrollbar-thin"
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Pill tone={urgencyTone(m.risk)} dot>
                {m.risk} Risk
              </Pill>
              <Pill tone={statusTone(m.status)}>{m.status}</Pill>
              <span className="text-[11px] text-muted-foreground font-mono">{m.id}</span>
            </div>
            <h2 className="font-display text-xl font-semibold tracking-tight">{m.title}</h2>
          </div>
          <button
            aria-label="Close MAP drawer"
            onClick={onClose}
            className="h-8 w-8 grid place-items-center rounded-lg hover:bg-white/5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-4">
          <KV k="Source" v={m.source} mono />
          <KV k="Department" v={m.dept} />
          <KV k="Owner" v={m.owner} />
          <KV k="Reviewer" v={m.reviewer} />
          <KV k="Deadline" v={m.deadline} mono />
          <KV k="Days left" v={`${daysUntil(m.deadline)}d`} mono />
        </div>

        <Section title="Action Description">
          Decompose the regulatory clause into a verifiable change to the SOP, system or control.
          The owner must implement the change and upload evidence that the Validator can
          independently verify.
        </Section>

        <Section title="Evidence Required">
          <div className="rounded-lg bg-black/30 border border-white/8 p-3 text-sm">
            {m.evidence}
          </div>
        </Section>

        <Section title="Sub-tasks">
          <ul className="space-y-1.5 text-sm">
            {[
              "Draft change request",
              "Get reviewer approval",
              "Implement in target system",
              "Upload evidence",
              "Pass Validator check",
            ].map((s, i) => (
              <li key={s} className="flex items-center gap-2">
                <span
                  className={`h-3.5 w-3.5 rounded border ${i < 2 ? "bg-emerald/30 border-emerald" : "border-white/15"}`}
                />
                <span className={i < 2 ? "line-through text-muted-foreground" : ""}>{s}</span>
              </li>
            ))}
          </ul>
        </Section>

        {m.status === "Validation Failed" && (
          <div className="mt-5 rounded-lg border border-critical/40 bg-critical/8 p-3 text-sm">
            <div className="flex items-center gap-2 text-critical font-semibold mb-1">
              <AlertTriangle className="h-4 w-4" /> Validation Failed
            </div>
            <div className="text-foreground/80">
              Validator found inconsistencies between SOP §4.1 and runbook. Resolve and resubmit.
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-2">
          <button
            onClick={onUploadEvidence}
            className="flex-1 h-10 rounded-lg bg-primary text-primary-foreground text-sm font-semibold glow-primary"
          >
            Upload Evidence
          </button>
          <button
            onClick={onReassign}
            disabled={reassigning}
            className="h-10 px-4 rounded-lg bg-white/5 border border-white/10 text-sm disabled:opacity-60"
          >
            {reassigning ? "Saving..." : "Reassign"}
          </button>
        </div>
      </motion.aside>
    </>
  );
}

function KV({ k, v, mono = false }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="rounded-lg bg-white/3 border border-white/8 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{k}</div>
      <div className={`text-sm mt-0.5 ${mono ? "font-mono" : "font-medium"}`}>{v}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <div className="text-[10px] uppercase tracking-[0.18em] text-primary/80 mb-2">{title}</div>
      <div className="text-sm text-muted-foreground leading-relaxed">{children}</div>
    </div>
  );
}
