import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from "recharts";
import { Clock, TrendingDown, AlertOctagon, Zap } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Pill } from "@/components/Pill";
import { Card, CardHead } from "./app.index";
import { motion } from "framer-motion";
import { fetchApi } from "@/lib/api";

export const Route = createFileRoute("/app/simulation")({
  component: Simulation,
});

const COST_VS_PENALTY = [
  { name: "Cost to Comply", value: 18.5, fill: "oklch(0.72 0.18 240)" },
  { name: "Penalty Exposure", value: 240, fill: "oklch(0.65 0.24 25)" },
];

const DEPT_CAPACITY = [
  { dept: "Legal", capacity: 85, required: 110 },
  { dept: "IT", capacity: 90, required: 70 },
  { dept: "Risk", capacity: 70, required: 60 },
  { dept: "Operations", capacity: 80, required: 95 },
  { dept: "Product", capacity: 60, required: 35 },
];

const TIMELINE = [
  { phase: "Gap Analysis", days: 3 },
  { phase: "SOP Drafting", days: 4 },
  { phase: "System Config", days: 6 },
  { phase: "UAT", days: 4 },
  { phase: "Evidence Pack", days: 2 },
  { phase: "Sign-off", days: 2 },
];

const HEATMAP = [["Legal", "IT", "Risk", "Ops", "Product"]];
const RISK_GRID = [
  [4, 2, 3, 5, 1],
  [3, 1, 2, 4, 1],
  [5, 3, 4, 5, 2],
  [4, 2, 3, 4, 1],
];

function Simulation() {
  const { data: simulation } = useQuery({
    queryKey: ["simulation", "RBI-2026-014"],
    queryFn: () => fetchApi("/simulation/RBI-2026-014", null as any),
  });
  const costVsPenalty = simulation
    ? [
        {
          name: "Cost to Comply",
          value: simulation.estimated_compliance_cost_lakhs,
          fill: "oklch(0.72 0.18 240)",
        },
        {
          name: "Penalty Exposure",
          value: simulation.estimated_penalty_exposure_lakhs,
          fill: "oklch(0.65 0.24 25)",
        },
      ]
    : COST_VS_PENALTY;
  const deptCapacity = simulation?.capacity ?? DEPT_CAPACITY;
  const timeline = simulation?.timeline ?? TIMELINE;
  const riskGrid = simulation?.risk_grid ?? RISK_GRID;

  return (
    <div>
      <PageHeader
        eyebrow="Simula Agent"
        title="Compliance Simulation · Crash Test"
        subtitle="Forecast cost, penalty exposure, workload and timeline before committing the organization to action."
        actions={
          <Pill tone="emerald" dot>
            Simulation ready
          </Pill>
        }
      />

      {}
      <div className="rounded-2xl glass-strong p-5 mb-5 relative overflow-hidden">
        <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-critical/20 blur-3xl pointer-events-none" />
        <div className="relative grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-6 items-center">
          <div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-amber mb-1.5">
              Active Simulation
            </div>
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              {simulation?.regulation ?? "RBI Digital Lending Disclosure Amendment"}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Effective {simulation?.days_until_deadline ?? 24} days from today ·{" "}
              {simulation?.departments_impacted ?? 5} departments impacted ·{" "}
              {simulation?.systems_impacted ?? 3} systems
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Stat
              icon={<TrendingDown />}
              label="Cost to comply"
              value={simulation?.estimated_compliance_cost ?? "₹18.5 L"}
              tone="primary"
            />
            <Stat
              icon={<AlertOctagon />}
              label="Penalty exposure"
              value={simulation?.estimated_penalty_exposure ?? "₹2.4 Cr"}
              tone="critical"
            />
            <Stat
              icon={<Clock />}
              label="Min. time"
              value={simulation?.minimum_completion_time ?? "21 days"}
              tone="amber"
            />
            <Stat
              icon={<Zap />}
              label="Recommendation"
              value={simulation?.recommendation ?? "Start Today"}
              tone="emerald"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mb-5">
        <Card>
          <CardHead
            title="Cost to Comply vs. Penalty Exposure"
            subtitle="₹ in Lakhs · log perspective"
          />
          <div className="h-[260px] mt-3">
            <ResponsiveContainer>
              <BarChart data={costVsPenalty} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid stroke="oklch(1 0 0 / 0.05)" horizontal={false} />
                <XAxis
                  type="number"
                  stroke="oklch(1 0 0 / 0.4)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  stroke="oklch(1 0 0 / 0.6)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  width={130}
                />
                <Tooltip
                  cursor={{ fill: "oklch(1 0 0 / 0.04)" }}
                  contentStyle={{
                    background: "oklch(0.18 0.025 250)",
                    border: "1px solid oklch(1 0 0 / 0.1)",
                    borderRadius: 8,
                  }}
                />
                <Bar dataKey="value" radius={[0, 8, 8, 0]}>
                  {costVsPenalty.map((d, i) => (
                    <Cell key={i} fill={d.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Penalty exposure is <span className="text-critical font-semibold">13× the cost</span> of
            timely compliance.
          </p>
        </Card>

        <Card>
          <CardHead
            title="Department Capacity vs. Demand"
            subtitle="Workload required to meet the deadline"
          />
          <div className="space-y-3 mt-4">
            {deptCapacity.map((d) => {
              const over = d.required > d.capacity;
              return (
                <div key={d.dept}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium">{d.dept}</span>
                    <span className={over ? "text-critical font-mono" : "text-emerald font-mono"}>
                      {d.required}/{d.capacity} hrs
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/8 overflow-hidden relative">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, d.required)}%` }}
                      transition={{ duration: 0.8 }}
                      className={`h-full ${over ? "bg-critical glow-critical" : "bg-emerald glow-emerald"}`}
                    />
                    <div
                      className="absolute top-0 h-full border-r border-white/30"
                      style={{ left: `${d.capacity}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5">
        <Card>
          <CardHead
            title="Implementation Timeline"
            subtitle="Estimated phases · gated by reviewer sign-off"
          />
          <div className="mt-5 relative">
            <div className="flex">
              {timeline.map((p, i) => (
                <div key={p.phase} className="flex-1 px-1">
                  <motion.div
                    initial={{ scaleX: 0, originX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ delay: i * 0.08, duration: 0.4 }}
                    className="h-2 rounded-full bg-gradient-to-r from-primary to-accent glow-cyan"
                  />
                  <div className="mt-2 text-[11px] font-medium">{p.phase}</div>
                  <div className="text-[10px] text-muted-foreground">{p.days} days</div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Day 0 · today</span>
              <span className="font-mono text-amber">Day 21 · go-live</span>
              <span className="font-mono text-critical">Day 24 · regulator deadline</span>
            </div>
          </div>
        </Card>

        <Card>
          <CardHead title="Risk Heatmap" subtitle="Departments × week" />
          <div className="mt-4">
            <div className="grid grid-cols-[60px_repeat(5,1fr)] gap-1">
              <div />
              {HEATMAP[0].map((d) => (
                <div key={d} className="text-[10px] text-muted-foreground text-center">
                  {d}
                </div>
              ))}
              {riskGrid.map((row, ri) => (
                <>
                  <div
                    key={`l${ri}`}
                    className="text-[10px] text-muted-foreground text-right pr-1 self-center"
                  >
                    W{ri + 1}
                  </div>
                  {row.map((v, ci) => (
                    <div
                      key={`${ri}-${ci}`}
                      className="aspect-square rounded-md border border-white/8"
                      style={{
                        background: `oklch(0.65 0.24 25 / ${v / 6})`,
                        boxShadow: v >= 4 ? "0 0 12px -4px oklch(0.65 0.24 25 / 0.7)" : "none",
                      }}
                      title={`Risk ${v}/5`}
                    />
                  ))}
                </>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px] text-muted-foreground">
              <span>Lower risk</span>
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((v) => (
                  <span
                    key={v}
                    className="h-2 w-4 rounded-sm"
                    style={{ background: `oklch(0.65 0.24 25 / ${v / 6})` }}
                  />
                ))}
              </div>
              <span>Higher risk</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: string;
}) {
  const cls =
    tone === "critical"
      ? "border-critical/30 text-critical"
      : tone === "amber"
        ? "border-amber/30 text-amber"
        : tone === "emerald"
          ? "border-emerald/30 text-emerald"
          : "border-primary/30 text-primary";
  return (
    <div className="rounded-xl glass px-4 py-3 min-w-[150px]">
      <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-wider ${cls}`}>
        <span className="[&>svg]:h-3 [&>svg]:w-3">{icon}</span>
        {label}
      </div>
      <div className="font-display text-xl font-semibold mt-1">{value}</div>
    </div>
  );
}
