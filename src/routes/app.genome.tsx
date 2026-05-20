import { createFileRoute } from "@tanstack/react-router";
import { useState, useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import ReactFlow, {
  Background,
  MiniMap,
  Controls,
  Handle,
  Position,
  type Node,
  type Edge,
  type NodeProps,
} from "reactflow";
import "reactflow/dist/style.css";
import {
  ArrowRight,
  FileText,
  Database,
  Users,
  ShieldCheck,
  BookOpen,
  Cpu,
  ScrollText,
} from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Pill } from "@/components/Pill";
import { fetchApi } from "@/lib/api";
import { Card } from "./app.index";

export const Route = createFileRoute("/app/genome")({
  component: Genome,
});

type NType = "regulation" | "sop" | "system" | "department" | "control" | "evidence" | "owner";

const NODE_META: Record<NType, { color: string; label: string; icon: any }> = {
  regulation: { color: "oklch(0.65 0.24 25)", label: "Regulation", icon: BookOpen },
  sop: { color: "oklch(0.82 0.16 75)", label: "SOP", icon: ScrollText },
  system: { color: "oklch(0.72 0.18 240)", label: "System", icon: Cpu },
  department: { color: "oklch(0.78 0.15 200)", label: "Department", icon: Users },
  control: { color: "oklch(0.74 0.17 160)", label: "Control", icon: ShieldCheck },
  evidence: { color: "oklch(0.96 0.01 250)", label: "Evidence", icon: FileText },
  owner: { color: "oklch(0.68 0.025 250)", label: "Owner", icon: Database },
};

type NData = {
  label: string;
  type: NType;
  sub?: string;
  impact?: number;
  regs?: string[];
  depts?: string[];
  sops?: string[];
  updated?: string;
  action?: string;
};

const initialNodes: Node<NData>[] = [
  {
    id: "r1",
    type: "g",
    position: { x: 0, y: 120 },
    data: {
      label: "RBI Digital KYC Amendment",
      type: "regulation",
      sub: "RBI-2026-014",
      impact: 92,
      depts: ["Operations", "IT", "Risk"],
      sops: ["Customer Onboarding SOP §3.4", "AML SOP §7"],
      updated: "2026-05-14",
      action: "Implement liveness checks; extend retention to 10y",
    },
  },
  {
    id: "s1",
    type: "g",
    position: { x: 280, y: 0 },
    data: {
      label: "Customer Onboarding SOP",
      type: "sop",
      sub: "v4 · draft",
      impact: 78,
      regs: ["RBI-2026-014"],
      depts: ["Operations"],
      updated: "2026-05-15",
    },
  },
  {
    id: "s2",
    type: "g",
    position: { x: 280, y: 240 },
    data: {
      label: "AML Monitoring SOP",
      type: "sop",
      sub: "v6 · live",
      impact: 64,
      regs: ["FATF-2026-A4"],
      depts: ["Risk"],
    },
  },
  {
    id: "sys1",
    type: "g",
    position: { x: 560, y: 0 },
    data: {
      label: "CRM System",
      type: "system",
      sub: "Salesforce · prod",
      impact: 71,
      depts: ["Operations", "Sales"],
    },
  },
  {
    id: "sys2",
    type: "g",
    position: { x: 560, y: 120 },
    data: { label: "Loan Origination System", type: "system", sub: "internal · v12", impact: 66 },
  },
  {
    id: "sys3",
    type: "g",
    position: { x: 560, y: 240 },
    data: { label: "Transaction Monitoring", type: "system", sub: "Actimize", impact: 59 },
  },
  {
    id: "d1",
    type: "g",
    position: { x: 840, y: 60 },
    data: { label: "Operations Team", type: "department", sub: "84 members", impact: 73 },
  },
  {
    id: "d2",
    type: "g",
    position: { x: 840, y: 200 },
    data: { label: "Risk Team", type: "department", sub: "31 members", impact: 65 },
  },
  {
    id: "c1",
    type: "g",
    position: { x: 1120, y: 0 },
    data: { label: "Liveness Verification Control", type: "control", sub: "C-204", impact: 88 },
  },
  {
    id: "c2",
    type: "g",
    position: { x: 1120, y: 240 },
    data: { label: "Threshold Tuning Control", type: "control", sub: "C-117", impact: 70 },
  },
  {
    id: "e1",
    type: "g",
    position: { x: 1400, y: 60 },
    data: {
      label: "Updated_KYC_SOP.pdf",
      type: "evidence",
      sub: "Partially Valid · 76%",
      impact: 76,
    },
  },
  {
    id: "e2",
    type: "g",
    position: { x: 1400, y: 200 },
    data: { label: "AML_Tuning_Backtest.xlsx", type: "evidence", sub: "Valid · 96%", impact: 96 },
  },
  {
    id: "o1",
    type: "g",
    position: { x: 1680, y: 60 },
    data: { label: "P. Mehta", type: "owner", sub: "Ops · MAP-1041" },
  },
  {
    id: "o2",
    type: "g",
    position: { x: 1680, y: 200 },
    data: { label: "N. Rao", type: "owner", sub: "Risk · MAP-1043" },
  },
];

const initialEdges: Edge[] = [
  { id: "e1", source: "r1", target: "s1", animated: true },
  { id: "e2", source: "r1", target: "s2", animated: true },
  { id: "e3", source: "s1", target: "sys1" },
  { id: "e4", source: "s1", target: "sys2" },
  { id: "e5", source: "s2", target: "sys3" },
  { id: "e6", source: "sys1", target: "d1" },
  { id: "e7", source: "sys2", target: "d1" },
  { id: "e8", source: "sys3", target: "d2" },
  { id: "e9", source: "d1", target: "c1" },
  { id: "e10", source: "d2", target: "c2" },
  { id: "e11", source: "c1", target: "e1", animated: true },
  { id: "e12", source: "c2", target: "e2", animated: true },
  { id: "e13", source: "e1", target: "o1" },
  { id: "e14", source: "e2", target: "o2" },
].map((e) => ({ ...e, style: { stroke: "oklch(0.82 0.14 200 / 0.5)", strokeWidth: 1.5 } }));

function GenomeNode({ data, selected }: NodeProps<NData>) {
  const meta = NODE_META[data.type];
  const Icon = meta.icon;
  return (
    <div
      className="px-3 py-2 rounded-xl glass-strong text-xs min-w-[170px] transition"
      style={{
        borderColor: selected ? meta.color : "oklch(1 0 0 / 0.12)",
        boxShadow: selected
          ? `0 0 0 1px ${meta.color}, 0 0 24px -4px ${meta.color}`
          : `0 0 16px -6px ${meta.color}55`,
      }}
    >
      <Handle
        type="target"
        position={Position.Left}
        style={{ background: meta.color, width: 6, height: 6, border: "none" }}
      />
      <div className="flex items-center gap-2">
        <div
          className="h-7 w-7 rounded-md grid place-items-center"
          style={{ background: `${meta.color}22`, color: meta.color }}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0">
          <div className="text-[9px] uppercase tracking-wider" style={{ color: meta.color }}>
            {meta.label}
          </div>
          <div className="font-semibold leading-tight truncate">{data.label}</div>
        </div>
      </div>
      {data.sub && (
        <div className="mt-1 text-[10px] text-muted-foreground truncate">{data.sub}</div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        style={{ background: meta.color, width: 6, height: 6, border: "none" }}
      />
    </div>
  );
}

const nodeTypes = { g: GenomeNode };

function Genome() {
  const { data: graph } = useQuery({
    queryKey: ["genome-graph"],
    queryFn: () => fetchApi("/genome/graph", null as any),
  });
  const flowNodes: Node<NData>[] = useMemo(() => {
    if (!graph?.nodes) return initialNodes;
    return graph.nodes.map((node: any) => ({
      id: node.id,
      type: "g",
      position: { x: node.x, y: node.y },
      data: {
        label: node.label,
        type: node.type,
        sub: node.sub,
        impact: node.impact,
        regs: node.regs,
        depts: node.depts,
        sops: node.sops,
        updated: node.updated,
        action: node.action,
      },
    }));
  }, [graph]);
  const flowEdges: Edge[] = useMemo(() => {
    if (!graph?.edges) return initialEdges;
    return graph.edges.map((edge: any) => ({
      ...edge,
      style: { stroke: "oklch(0.82 0.14 200 / 0.5)", strokeWidth: 1.5 },
    }));
  }, [graph]);
  const [selected, setSelected] = useState<Node<NData> | null>(initialNodes[0]);

  const onNodeClick = useCallback((_: unknown, n: Node) => setSelected(n as Node<NData>), []);

  return (
    <div>
      <PageHeader
        eyebrow="Compliance Genome"
        title="The DNA of Your Compliance Posture"
        subtitle="Every regulation traced through SOPs, systems, departments, controls, evidence and owners. Click any node to see its impact chain."
        actions={
          <Pill tone="cyan" dot>
            Genome Agent · live mapping
          </Pill>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-5">
        <Card className="p-0 overflow-hidden h-[640px]">
          <div className="h-full w-full">
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={nodeTypes}
              onNodeClick={onNodeClick}
              fitView
              proOptions={{ hideAttribution: true }}
              defaultEdgeOptions={{ animated: false }}
            >
              <Background gap={24} size={1} color="oklch(1 0 0 / 0.05)" />
              <MiniMap
                style={{
                  background: "oklch(0.18 0.025 250)",
                  border: "1px solid oklch(1 0 0 / 0.1)",
                  borderRadius: 8,
                }}
                maskColor="oklch(0.12 0.02 250 / 0.8)"
                nodeColor={(n) => NODE_META[(n.data as NData).type].color}
              />
              <Controls className="!bg-panel !border-white/10 !rounded-lg" />
            </ReactFlow>
          </div>
        </Card>

        <div className="space-y-4">
          {selected && <NodePanel n={selected.data} />}
          <ImpactChain />
          <Legend />
        </div>
      </div>
    </div>
  );
}

function NodePanel({ n }: { n: NData }) {
  const meta = NODE_META[n.type];
  const Icon = meta.icon;
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl glass p-5"
    >
      <div className="flex items-center gap-3 mb-3">
        <div
          className="h-10 w-10 rounded-lg grid place-items-center"
          style={{
            background: `${meta.color}22`,
            color: meta.color,
            boxShadow: `0 0 24px -8px ${meta.color}`,
          }}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wider" style={{ color: meta.color }}>
            {meta.label}
          </div>
          <div className="font-display font-semibold tracking-tight">{n.label}</div>
        </div>
      </div>

      {n.impact != null && (
        <div className="rounded-lg bg-white/3 border border-white/8 p-3 mb-3">
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-muted-foreground">Impact Score</span>
            <span className="font-mono font-semibold">{n.impact}/100</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${n.impact}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="h-full rounded-full"
              style={{ background: `linear-gradient(90deg, ${meta.color}, oklch(0.82 0.14 200))` }}
            />
          </div>
        </div>
      )}

      <dl className="space-y-2 text-xs">
        {n.regs && <Row k="Linked regulations" v={n.regs.join(", ")} />}
        {n.depts && <Row k="Departments affected" v={n.depts.join(", ")} />}
        {n.sops && <Row k="SOP lines affected" v={n.sops.join(" · ")} />}
        {n.updated && <Row k="Last updated" v={n.updated} />}
        {n.action && <Row k="Required action" v={n.action} />}
        {n.sub && <Row k="Reference" v={n.sub} />}
      </dl>
    </motion.div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 py-1.5 border-b border-white/5 last:border-0">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="text-foreground/85">{v}</dd>
    </div>
  );
}

function ImpactChain() {
  const chain: { label: string; sub: string; type: NType }[] = [
    { label: "RBI Digital KYC", sub: "Regulation", type: "regulation" },
    { label: "Customer Onboarding SOP §3.4", sub: "SOP", type: "sop" },
    { label: "CRM + LOS", sub: "Systems", type: "system" },
    { label: "Operations Team", sub: "Department", type: "department" },
    { label: "Updated_KYC_SOP.pdf", sub: "Evidence", type: "evidence" },
    { label: "Audit Pack APB-Q2-2026", sub: "Audit Report", type: "regulation" },
  ];
  return (
    <div className="rounded-2xl glass p-5">
      <div className="text-[10px] uppercase tracking-[0.18em] text-primary/80 mb-3">
        Impact Chain
      </div>
      <div className="space-y-2">
        {chain.map((c, i) => {
          const meta = NODE_META[c.type];
          return (
            <div key={i} className="flex items-center gap-2.5">
              <div
                className="h-7 w-7 rounded-md grid place-items-center shrink-0"
                style={{ background: `${meta.color}22`, color: meta.color }}
              >
                <span className="text-[10px] font-mono">{i + 1}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">{c.label}</div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  {c.sub}
                </div>
              </div>
              {i < chain.length - 1 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="rounded-2xl glass p-5">
      <div className="text-[10px] uppercase tracking-[0.18em] text-primary/80 mb-3">Node Types</div>
      <div className="grid grid-cols-2 gap-1.5 text-xs">
        {Object.entries(NODE_META).map(([k, m]) => (
          <div key={k} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: m.color }} />
            <span className="text-muted-foreground">{m.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
