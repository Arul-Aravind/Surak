import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  BarChart,
  Bar,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
} from "recharts";
import { TrendingUp, TrendingDown, ArrowUpRight } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Pill } from "@/components/Pill";
import { Counter } from "@/components/Counter";
import { KPIS, RISK_TIMELINE, DEPT_WORKLOAD, ACTIVITY } from "@/lib/mock-data";
import { API_BASE, fetchApi, postApi } from "@/lib/api";
import { downloadFromUrl, downloadJson } from "@/lib/actions";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/app/")({
  component: CommandCenter,
});

function CommandCenter() {
  const { data } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () =>
      fetchApi("/dashboard", {
        kpis: KPIS,
        risk_timeline: RISK_TIMELINE,
        department_workload: DEPT_WORKLOAD,
        activity: ACTIVITY,
        readiness: 87,
      }),
    refetchInterval: 15000,
  });
  const kpis = data?.kpis ?? KPIS;
  const riskTimeline = data?.risk_timeline ?? RISK_TIMELINE;
  const deptWorkload = data?.department_workload ?? DEPT_WORKLOAD;
  const activity = data?.activity ?? ACTIVITY;
  const readiness = data?.readiness ?? 87;
  const generateBoardBrief = useMutation({
    mutationFn: () =>
      postApi<any>("/audit/report/generate", { report_type: "Internal Board Compliance Brief" }),
    onSuccess: (report) => {
      downloadFromUrl(`${report.id}.html`, `${API_BASE}/audit/reports/${report.id}/html`)
        .then(() =>
          toast.success("Board brief generated", {
            description: `${report.audit_readiness_score}% readiness · ${report.final_status}`,
          }),
        )
        .catch((error) =>
          toast.error("Board brief download failed", {
            description: error instanceof Error ? error.message : "Try again.",
          }),
        );
    },
    onError: (error) =>
      toast.error("Board brief failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Command Center"
        title="Compliance Operations · Live"
        subtitle="Real-time view of regulatory ingest, agent throughput, organizational impact and audit readiness."
        actions={
          <>
            <Pill tone="emerald" dot>
              All systems nominal
            </Pill>
            <button
              onClick={() => {
                downloadJson(
                  `compligenome-snapshot-${new Date().toISOString().slice(0, 10)}.json`,
                  data ?? { kpis, riskTimeline, deptWorkload, activity, readiness },
                );
                toast.success("Snapshot exported");
              }}
              className="h-9 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-3 text-xs font-medium"
            >
              Export snapshot
            </button>
            <button
              onClick={() => generateBoardBrief.mutate()}
              disabled={generateBoardBrief.isPending}
              className="h-9 rounded-lg bg-primary text-primary-foreground px-3 text-xs font-semibold glow-primary disabled:opacity-60"
            >
              {generateBoardBrief.isPending ? "Generating..." : "Generate Board Brief"}
            </button>
          </>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {kpis.map((k, i) => (
          <KpiCard key={k.label} {...k} i={i} />
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-6">
        <Card className="xl:col-span-2">
          <CardHead
            title="Regulatory Risk Timeline"
            subtitle="Critical · High · Medium events ingested per month"
            right={
              <Pill tone="primary" dot>
                Live
              </Pill>
            }
          />
          <div className="h-[280px] mt-2">
            <ResponsiveContainer>
              <AreaChart data={riskTimeline} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="gcrit" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.65 0.24 25)" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="oklch(0.65 0.24 25)" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="ghigh" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.82 0.16 75)" stopOpacity="0.45" />
                    <stop offset="100%" stopColor="oklch(0.82 0.16 75)" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="gmed" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.72 0.18 240)" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="oklch(0.72 0.18 240)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="oklch(1 0 0 / 0.05)" vertical={false} />
                <XAxis
                  dataKey="m"
                  stroke="oklch(1 0 0 / 0.4)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="oklch(1 0 0 / 0.4)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="med"
                  stroke="oklch(0.72 0.18 240)"
                  strokeWidth={1.5}
                  fill="url(#gmed)"
                />
                <Area
                  type="monotone"
                  dataKey="high"
                  stroke="oklch(0.82 0.16 75)"
                  strokeWidth={1.5}
                  fill="url(#ghigh)"
                />
                <Area
                  type="monotone"
                  dataKey="critical"
                  stroke="oklch(0.65 0.24 25)"
                  strokeWidth={1.5}
                  fill="url(#gcrit)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <Legend
            items={[
              { label: "Critical", color: "bg-critical" },
              { label: "High", color: "bg-amber" },
              { label: "Medium", color: "bg-primary" },
            ]}
          />
        </Card>

        <Card>
          <CardHead title="Compliance Health" subtitle="Composite audit-readiness score" />
          <div className="h-[280px] mt-2 relative">
            <ResponsiveContainer>
              <RadialBarChart
                innerRadius="60%"
                outerRadius="100%"
                data={[{ name: "score", value: readiness, fill: "url(#gring)" }]}
                startAngle={90}
                endAngle={-270}
              >
                <defs>
                  <linearGradient id="gring" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.78 0.15 200)" />
                    <stop offset="100%" stopColor="oklch(0.72 0.18 240)" />
                  </linearGradient>
                </defs>
                <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                <RadialBar
                  background={{ fill: "oklch(1 0 0 / 0.05)" }}
                  dataKey="value"
                  cornerRadius={20}
                />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div className="font-display text-5xl font-semibold">
                <Counter to={readiness} suffix="%" />
              </div>
              <div className="text-xs text-muted-foreground mt-1">Audit Readiness</div>
              <div className="text-[11px] text-emerald mt-2 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" /> +4% vs last month
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { k: "Evidence", v: "92%" },
              { k: "Coverage", v: "88%" },
              { k: "Timeliness", v: "81%" },
            ].map((s) => (
              <div key={s.k} className="rounded-lg bg-white/3 border border-white/8 p-2">
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  {s.k}
                </div>
                <div className="text-sm font-semibold mt-0.5">{s.v}</div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="xl:col-span-2">
          <CardHead
            title="Department Workload"
            subtitle="Open MAPs assigned, weighted by risk and deadline proximity"
          />
          <div className="h-[260px] mt-2">
            <ResponsiveContainer>
              <BarChart data={deptWorkload} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid stroke="oklch(1 0 0 / 0.05)" vertical={false} />
                <XAxis
                  dataKey="dept"
                  stroke="oklch(1 0 0 / 0.4)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="oklch(1 0 0 / 0.4)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "oklch(1 0 0 / 0.04)" }} />
                <Bar dataKey="load" fill="oklch(0.72 0.18 240)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHead
            title="Live Agent Activity"
            subtitle="Streaming events"
            right={
              <Pill tone="emerald" dot>
                Live
              </Pill>
            }
          />
          <div className="space-y-2.5 mt-3 max-h-[260px] overflow-y-auto scrollbar-thin pr-1">
            {activity.map((a, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex gap-3 text-xs"
              >
                <div className="text-muted-foreground font-mono tabular-nums w-8 shrink-0">
                  {a.t}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Pill tone={a.tone as never}>{a.agent}</Pill>
                  </div>
                  <div className="mt-1 text-foreground/85 leading-snug">{a.msg}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  delta,
  tone,
  i,
}: {
  label: string;
  value: string | number;
  delta: string;
  tone: string;
  i: number;
}) {
  const negative = /overdue|escalated|exposure/i.test(delta);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.04 }}
      className="relative rounded-xl glass p-4 overflow-hidden group hover:border-white/20 transition"
    >
      <div
        className={cn(
          "absolute -top-12 -right-12 h-32 w-32 rounded-full blur-3xl opacity-30 group-hover:opacity-50 transition",
          tone === "primary" && "bg-primary",
          tone === "cyan" && "bg-cyan",
          tone === "emerald" && "bg-emerald",
          tone === "amber" && "bg-amber",
          tone === "critical" && "bg-critical",
        )}
      />
      <div className="relative">
        <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{label}</div>
        <div className="mt-2 font-display text-3xl font-semibold tracking-tight">
          {typeof value === "number" ? <Counter to={value} /> : value}
        </div>
        <div
          className={cn(
            "mt-1.5 text-[11px] flex items-center gap-1",
            negative ? "text-critical" : "text-emerald",
          )}
        >
          {negative ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
          {delta}
        </div>
      </div>
    </motion.div>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-2xl glass p-5", className)}>{children}</div>;
}

export function CardHead({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="font-display font-semibold tracking-tight">{title}</div>
        {subtitle && <div className="text-xs text-muted-foreground mt-0.5">{subtitle}</div>}
      </div>
      {right}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex items-center gap-4 mt-2 text-[11px] text-muted-foreground">
      {items.map((i) => (
        <div key={i.label} className="flex items-center gap-1.5">
          <span className={cn("h-2 w-2 rounded-sm", i.color)} />
          {i.label}
        </div>
      ))}
    </div>
  );
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg glass-strong p-2.5 text-xs">
      <div className="font-mono text-muted-foreground mb-1">{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-sm" style={{ background: p.color || p.fill }} />
          <span className="text-muted-foreground capitalize">{p.dataKey}</span>
          <span className="ml-auto font-semibold tabular-nums">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

export { ArrowUpRight };
