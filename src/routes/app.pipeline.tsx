import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  Brain,
  Network as NetIcon,
  Scale,
  FlaskConical,
  Route as RouteIcon,
  ShieldCheck,
  FileText,
  X,
  Activity,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Pill, statusTone } from "@/components/Pill";
import { AGENTS } from "@/lib/mock-data";
import { fetchApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/app/pipeline")({
  component: Pipeline,
});

const ICONS: Record<string, any> = {
  sentinel: Eye,
  lexis: Brain,
  genome: NetIcon,
  arbiter: Scale,
  simula: FlaskConical,
  router: RouteIcon,
  validator: ShieldCheck,
  auditron: FileText,
};

function Pipeline() {
  const navigate = useNavigate();
  const { data: agents = AGENTS } = useQuery({
    queryKey: ["agents"],
    queryFn: () => fetchApi("/agents", AGENTS),
    refetchInterval: 12000,
  });
  const [open, setOpen] = useState<(typeof AGENTS)[number] | null>(null);
  const [paused, setPaused] = useState<Set<string>>(() => new Set());

  return (
    <div>
      <PageHeader
        eyebrow="Agent Pipeline"
        title="Eight Agents · One Continuous Compliance Brain"
        subtitle="Each agent owns a discrete cognitive task. They hand off through a streaming, observable pipeline."
        actions={
          <Pill tone="primary" dot>
            Streaming
          </Pill>
        }
      />

      {}
      <div className="relative glass-strong rounded-2xl p-5 md:p-8 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-40 pointer-events-none" />
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="gpipe" x1="0" x2="1">
              <stop offset="0%" stopColor="oklch(0.72 0.18 240)" stopOpacity="0" />
              <stop offset="50%" stopColor="oklch(0.82 0.14 200)" stopOpacity="0.7" />
              <stop offset="100%" stopColor="oklch(0.72 0.18 240)" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {agents.map((a, i) => {
            const Icon = ICONS[a.id];
            return (
              <motion.button
                key={a.id}
                onClick={() => setOpen(a)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="text-left group relative rounded-xl glass p-4 hover:border-primary/30 transition overflow-hidden"
              >
                <div className="absolute -top-10 -right-10 h-28 w-28 rounded-full bg-primary/20 blur-2xl opacity-50 group-hover:opacity-100 transition" />
                <div className="relative flex items-start gap-3">
                  <div className="h-10 w-10 shrink-0 rounded-lg bg-gradient-to-br from-primary/30 to-accent/20 border border-white/15 grid place-items-center glow-cyan">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-semibold tracking-tight flex items-center gap-2">
                      {a.name}
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full pulse-dot",
                          a.status === "Monitoring" && "bg-primary",
                          a.status === "Processing" && "bg-cyan",
                          a.status === "Completed" && "bg-emerald",
                          a.status === "Escalated" && "bg-critical",
                        )}
                      />
                    </div>
                    <div className="text-[11px] text-muted-foreground">{a.role}</div>
                  </div>
                </div>

                <p className="relative mt-3 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {a.desc}
                </p>

                <div className="relative mt-3 space-y-1.5 text-[11px]">
                  <Row k="Input" v={a.input} />
                  <Row k="Output" v={a.output} />
                </div>

                <div className="relative mt-3 flex items-center justify-between text-[10px]">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Activity className="h-3 w-3" /> {a.time}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-muted-foreground">conf.</span>
                    <span className="font-mono font-semibold text-primary">{a.conf}%</span>
                  </div>
                </div>

                <div className="relative mt-3 pt-3 border-t border-white/8">
                  <Pill tone={statusTone(paused.has(a.id) ? "Paused" : a.status)} dot>
                    {paused.has(a.id) ? "Paused" : a.status}
                  </Pill>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 28, stiffness: 240 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-[480px] glass-strong border-l border-white/10 z-50 p-6 overflow-y-auto scrollbar-thin"
            >
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/30 to-accent/20 border border-white/15 grid place-items-center glow-cyan">
                    {(() => {
                      const I = ICONS[open.id];
                      return <I className="h-6 w-6 text-primary" />;
                    })()}
                  </div>
                  <div>
                    <div className="font-display text-lg font-semibold">{open.name} Agent</div>
                    <div className="text-xs text-muted-foreground">{open.role}</div>
                  </div>
                </div>
                <button
                  aria-label="Close agent drawer"
                  onClick={() => setOpen(null)}
                  className="h-8 w-8 grid place-items-center rounded-lg hover:bg-white/5"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-sm text-muted-foreground leading-relaxed">{open.desc}</p>

              <div className="mt-5 grid grid-cols-3 gap-2">
                <Stat label="Confidence" value={`${open.conf}%`} />
                <Stat label="Processing" value={open.time} />
                <Stat label="Status" value={open.status} />
              </div>

              <Block title="Input">{open.input}</Block>
              <Block title="Output">{open.output}</Block>

              <Block title="Recent Events">
                <ul className="space-y-2 text-xs">
                  {[
                    "14:08 · processed batch #4421",
                    "14:02 · handed off to next agent",
                    "13:58 · escalated 1 item to human review",
                    "13:44 · model recalibrated · drift 0.4%",
                  ].map((e) => (
                    <li key={e} className="flex items-center gap-2 text-muted-foreground">
                      <span className="h-1 w-1 rounded-full bg-primary" />
                      {e}
                    </li>
                  ))}
                </ul>
              </Block>

              <div className="mt-6 flex gap-2">
                <button
                  onClick={() => {
                    setOpen(null);
                    navigate({ to: "/app/reports" });
                    toast.info(`${open.name} logs opened`, {
                      description: "Audit trail is visible in Audit Reports.",
                    });
                  }}
                  className="flex-1 h-10 rounded-lg bg-primary text-primary-foreground text-sm font-semibold glow-primary"
                >
                  Open logs
                </button>
                <button
                  onClick={() => {
                    setPaused((prev) => {
                      const next = new Set(prev);
                      if (next.has(open.id)) next.delete(open.id);
                      else next.add(open.id);
                      return next;
                    });
                    toast(paused.has(open.id) ? `${open.name} resumed` : `${open.name} paused`);
                  }}
                  className="h-10 px-4 rounded-lg bg-white/5 border border-white/10 text-sm"
                >
                  {paused.has(open.id) ? "Resume" : "Pause"}
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-2">
      <span className="text-muted-foreground w-12 shrink-0">{k}</span>
      <span className="truncate">{v}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-white/3 border border-white/8 p-2.5">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold mt-0.5">{value}</div>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <div className="text-[10px] uppercase tracking-[0.18em] text-primary/80 mb-1.5">{title}</div>
      <div className="text-sm text-foreground/85">{children}</div>
    </div>
  );
}
