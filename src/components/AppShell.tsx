import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Radio,
  Workflow,
  ListChecks,
  Network,
  Scale,
  FlaskConical,
  ShieldCheck,
  FileText,
  Settings,
  Search,
  Bell,
  ChevronRight,
} from "lucide-react";
import { ORG } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { toast } from "sonner";

const nav = [
  { to: "/app", label: "Command Center", icon: LayoutDashboard, exact: true },
  { to: "/app/feed", label: "Regulatory Feed", icon: Radio },
  { to: "/app/pipeline", label: "Agent Pipeline", icon: Workflow },
  { to: "/app/maps", label: "MAPs", icon: ListChecks },
  { to: "/app/genome", label: "Compliance Genome", icon: Network },
  { to: "/app/conflicts", label: "Conflict Resolution", icon: Scale },
  { to: "/app/simulation", label: "Simulation", icon: FlaskConical },
  { to: "/app/evidence", label: "Evidence Validation", icon: ShieldCheck },
  { to: "/app/reports", label: "Audit Reports", icon: FileText },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (r) => r.location.pathname });

  return (
    <div className="min-h-screen grid-bg">
      <div className="flex min-h-screen">
        {}
        <aside className="hidden lg:flex w-[260px] shrink-0 flex-col border-r border-white/8 bg-panel/40 backdrop-blur-xl">
          <Link to="/" className="flex items-center gap-2.5 px-5 h-16 border-b border-white/8">
            <Logo />
            <div className="leading-tight">
              <div className="font-display font-semibold tracking-tight">CompliGenome</div>
              <div className="text-[10px] text-muted-foreground uppercase tracking-[0.18em]">
                AI · Command
              </div>
            </div>
          </Link>

          <div className="px-3 py-4 space-y-0.5 flex-1 overflow-y-auto scrollbar-thin">
            <div className="px-3 pb-2 text-[10px] text-muted-foreground uppercase tracking-[0.18em]">
              Workspace
            </div>
            {nav.map((n) => {
              const active = n.exact ? path === n.to : path.startsWith(n.to);
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={cn(
                    "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors relative",
                    active
                      ? "bg-primary/10 text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-primary glow-cyan"
                    />
                  )}
                  <n.icon className={cn("h-4 w-4", active && "text-primary")} />
                  <span className="flex-1">{n.label}</span>
                  {active && <ChevronRight className="h-3.5 w-3.5 text-primary" />}
                </Link>
              );
            })}
          </div>

          <div className="m-3 rounded-xl glass p-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald pulse-dot" />
              <span className="text-emerald font-medium">All agents online</span>
            </div>
            <div className="mt-1.5 text-[11px] text-muted-foreground">
              8/8 agents · last sync 12s
            </div>
          </div>
        </aside>

        {}
        <div className="flex-1 flex flex-col min-w-0">
          <TopBar />
          <main className="flex-1 p-5 md:p-7 min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}

function TopBar() {
  return (
    <header className="h-16 shrink-0 border-b border-white/8 bg-background/40 backdrop-blur-xl flex items-center px-5 md:px-7 gap-3 sticky top-0 z-30">
      <div className="hidden md:flex items-center gap-2 text-xs text-muted-foreground">
        <span className="rounded-md border border-white/10 bg-white/5 px-2 py-1 font-mono">
          {ORG}
        </span>
        <span className="text-white/20">/</span>
        <span>Production</span>
      </div>

      <div className="flex-1 max-w-xl ml-auto md:ml-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            placeholder="Search regulations, MAPs, evidence, owners…"
            className="w-full h-10 rounded-lg bg-white/5 border border-white/10 pl-9 pr-16 text-sm placeholder:text-muted-foreground/70 focus:outline-none focus:border-primary/50 focus:bg-white/8 transition-colors"
          />
          <kbd className="hidden md:inline-flex absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground border border-white/10 rounded px-1.5 py-0.5 font-mono">
            ⌘K
          </kbd>
        </div>
      </div>

      <button
        aria-label="Show compliance alerts"
        onClick={() =>
          toast.info("3 compliance alerts", {
            description: "1 conflict escalated, 1 evidence item validated, 1 report ready.",
          })
        }
        className="relative h-10 w-10 grid place-items-center rounded-lg hover:bg-white/5 border border-transparent hover:border-white/10 transition"
      >
        <Bell className="h-4 w-4 text-muted-foreground" />
        <span className="absolute top-2 right-2.5 h-1.5 w-1.5 rounded-full bg-critical glow-critical" />
      </button>

      <div className="flex items-center gap-2.5 pl-3 border-l border-white/8">
        <div className="hidden md:block text-right leading-tight">
          <div className="text-xs font-medium">A. Iyer</div>
          <div className="text-[10px] text-muted-foreground">Chief Compliance Officer</div>
        </div>
        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-primary to-accent grid place-items-center text-xs font-semibold text-primary-foreground">
          AI
        </div>
      </div>
    </header>
  );
}

export function Logo() {
  return (
    <div className="relative h-9 w-9 grid place-items-center rounded-lg bg-gradient-to-br from-primary/30 to-accent/20 border border-white/15">
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 text-primary"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      >
        <path d="M12 2a5 5 0 0 0-5 5v4a5 5 0 0 0 5 5 5 5 0 0 0 5-5V7a5 5 0 0 0-5-5Z" />
        <path d="M7 7c2 2 8 2 10 0M7 11c2 2 8 2 10 0M9 22c1-3 5-3 6 0" />
      </svg>
      <span className="absolute inset-0 rounded-lg shadow-[0_0_18px_-4px_oklch(0.72_0.18_240_/_0.7)]" />
    </div>
  );
}
