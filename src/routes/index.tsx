import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, Workflow, ShieldCheck, Activity, Sparkles } from "lucide-react";
import { Logo } from "@/components/AppShell";
import { Pill } from "@/components/Pill";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CompliGenome AI — Autonomous Regulatory Compliance Intelligence" },
      {
        name: "description",
        content:
          "Multi-agent compliance OS that monitors RBI, SEBI, IRDAI, MCA, Gazette, FATF, Basel and court sources, converts regulation into Measurable Action Points, validates evidence and generates audit-ready proof.",
      },
      { property: "og:title", content: "CompliGenome AI — From Regulation to Audit Proof" },
      {
        property: "og:description",
        content:
          "Autonomous regulatory compliance intelligence for banks, NBFCs, insurers and listed enterprises.",
      },
    ],
  }),
  component: Landing,
});

const PIPELINE = [
  {
    k: "sources",
    label: "Sources",
    sub: "RBI · SEBI · IRDAI · MCA · FATF · Basel · Gazette · Courts",
  },
  { k: "sentinel", label: "Sentinel", sub: "The Watcher" },
  { k: "lexis", label: "Lexis", sub: "The Interpreter" },
  { k: "genome", label: "Genome", sub: "The DNA Mapper" },
  { k: "arbiter", label: "Arbiter", sub: "The Judge" },
  { k: "simula", label: "Simula", sub: "The Crash Tester" },
  { k: "router", label: "Router", sub: "The Assigner" },
  { k: "validator", label: "Validator", sub: "The Auditor" },
  { k: "auditron", label: "Auditron", sub: "The Reporter" },
  { k: "report", label: "Audit Report", sub: "Regulator-ready · Immutable" },
];

function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-60 pointer-events-none" />
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[480px] w-[900px] rounded-full bg-primary/20 blur-[140px] pointer-events-none" />
      <div className="absolute top-40 right-0 h-[420px] w-[700px] rounded-full bg-accent/10 blur-[140px] pointer-events-none" />

      {}
      <nav className="relative z-10 flex items-center justify-between px-6 md:px-10 h-20">
        <Link to="/" className="flex items-center gap-2.5">
          <Logo />
          <div className="leading-tight">
            <div className="font-display font-semibold tracking-tight">CompliGenome AI</div>
            <div className="text-[10px] text-muted-foreground uppercase tracking-[0.2em]">
              From Regulation to Audit Proof
            </div>
          </div>
        </Link>
        <div className="hidden md:flex items-center gap-7 text-sm text-muted-foreground">
          <Link to="/app/pipeline" className="hover:text-foreground transition">
            Agents
          </Link>
          <Link to="/app/genome" className="hover:text-foreground transition">
            Genome
          </Link>
          <a href="#flow" className="hover:text-foreground transition">
            Pipeline
          </a>
          <Link to="/app/reports" className="hover:text-foreground transition">
            Trust
          </Link>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-3.5 h-9 text-sm font-medium transition"
          >
            Sign in
          </Link>
          <Link
            to="/app"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary text-primary-foreground px-3.5 h-9 text-sm font-semibold glow-primary hover:brightness-110 transition"
          >
            Launch Command Center <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </nav>

      {}
      <section className="relative z-10 px-6 md:px-10 pt-12 md:pt-20 pb-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-5xl"
        >
          <Pill tone="primary" dot className="mb-5">
            <Sparkles className="h-3 w-3" /> Multi-Agent Compliance OS · v2.4
          </Pill>
          <h1 className="font-display text-[40px] md:text-[64px] leading-[1.05] font-semibold tracking-tight">
            <span className="text-gradient">Autonomous Regulatory</span>
            <br />
            <span className="text-foreground">Compliance Intelligence</span>
          </h1>
          <p className="mt-6 max-w-3xl text-base md:text-lg text-muted-foreground leading-relaxed">
            Monitor regulatory change, convert legal complexity into measurable action, validate
            compliance evidence, and generate audit-ready proof across RBI, SEBI, IRDAI, MCA, FATF,
            Basel, Gazette and court sources — in one continuously-running command center.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/app"
              className="group inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-5 h-12 text-sm font-semibold glow-primary hover:brightness-110 transition"
            >
              Launch Command Center
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition" />
            </Link>
            <a
              href="#flow"
              className="inline-flex items-center gap-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 px-5 h-12 text-sm font-semibold transition"
            >
              <Workflow className="h-4 w-4" /> View Agent Pipeline
            </a>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald" /> SOC 2 · ISO 27001 · DPDP-ready
            </div>
            <div className="flex items-center gap-2">
              <Activity className="h-3.5 w-3.5 text-primary" /> 247 sources monitored in real time
            </div>
            <div className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald pulse-dot" /> 1,248 regulations
              processed this year
            </div>
          </div>
        </motion.div>
      </section>

      {}
      <section id="flow" className="relative z-10 px-6 md:px-10 pb-24">
        <div className="glass-strong rounded-2xl p-6 md:p-10 relative overflow-hidden">
          <div className="absolute inset-0 grid-bg opacity-40 pointer-events-none" />
          <div className="relative flex flex-wrap items-end justify-between gap-3 mb-8">
            <div>
              <div className="text-[10px] uppercase tracking-[0.22em] text-primary/80 mb-1.5">
                Agent Pipeline
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-semibold tracking-tight">
                From a regulator's PDF to your boardroom — in minutes.
              </h2>
            </div>
            <div className="text-xs text-muted-foreground flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald pulse-dot" /> Live · streaming
            </div>
          </div>

          <PipelineGraphic />
        </div>
      </section>
    </div>
  );
}

function PipelineGraphic() {
  return (
    <div className="relative">
      <div className="overflow-x-auto scrollbar-thin pb-3">
        <div className="relative min-w-[1100px]">
          {}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="gflow" x1="0" x2="1">
                <stop offset="0%" stopColor="oklch(0.72 0.18 240)" stopOpacity="0.1" />
                <stop offset="50%" stopColor="oklch(0.82 0.14 200)" stopOpacity="0.8" />
                <stop offset="100%" stopColor="oklch(0.72 0.18 240)" stopOpacity="0.1" />
              </linearGradient>
            </defs>
            <line
              x1="0"
              y1="60"
              x2="100%"
              y2="60"
              stroke="url(#gflow)"
              strokeWidth="1.5"
              className="flow-line"
            />
          </svg>

          <div className="grid grid-cols-10 gap-3 relative">
            {PIPELINE.map((n, i) => (
              <motion.div
                key={n.k}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className="flex flex-col items-center text-center"
              >
                <div className="relative h-[120px] w-full">
                  <div className="absolute top-[44px] left-1/2 -translate-x-1/2 h-8 w-8 rounded-full border border-primary/40 bg-panel/80 backdrop-blur grid place-items-center glow-cyan">
                    <span className="h-2 w-2 rounded-full bg-cyan pulse-dot" />
                  </div>
                </div>
                <div className="mt-1 text-[11px] font-display font-semibold tracking-tight">
                  {n.label}
                </div>
                <div className="text-[10px] text-muted-foreground leading-tight mt-0.5 px-1">
                  {n.sub}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { k: "Latency", v: "8.2s", s: "median ingest → MAPs" },
          { k: "Accuracy", v: "94%", s: "Lexis interpretation conf." },
          { k: "Coverage", v: "247", s: "regulatory sources" },
          { k: "Audit", v: "Immutable", s: "hash-chained trail" },
        ].map((m) => (
          <div key={m.k} className="rounded-xl glass p-4">
            <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              {m.k}
            </div>
            <div className="mt-1 font-display text-2xl font-semibold">{m.v}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">{m.s}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
