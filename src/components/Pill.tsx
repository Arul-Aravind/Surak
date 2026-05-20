import { cn } from "@/lib/utils";

type Tone = "primary" | "cyan" | "emerald" | "amber" | "critical" | "muted";

const tones: Record<Tone, string> = {
  primary: "bg-primary/12 text-primary border-primary/30",
  cyan: "bg-cyan/12 text-cyan border-cyan/30",
  emerald: "bg-emerald/12 text-emerald border-emerald/30",
  amber: "bg-amber/12 text-amber border-amber/30",
  critical: "bg-critical/15 text-critical border-critical/35",
  muted: "bg-white/5 text-muted-foreground border-white/10",
};

export function Pill({
  children,
  tone = "muted",
  className,
  dot = false,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide uppercase",
        tones[tone],
        className,
      )}
    >
      {dot && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full pulse-dot",
            {
              primary: "bg-primary",
              cyan: "bg-cyan",
              emerald: "bg-emerald",
              amber: "bg-amber",
              critical: "bg-critical",
              muted: "bg-muted-foreground",
            }[tone],
          )}
        />
      )}
      {children}
    </span>
  );
}

export function urgencyTone(u: string): Tone {
  if (u === "Critical") return "critical";
  if (u === "High") return "amber";
  if (u === "Medium") return "cyan";
  return "muted";
}

export function sourceTone(s: string): Tone {
  switch (s) {
    case "RBI":
      return "primary";
    case "SEBI":
      return "cyan";
    case "IRDAI":
      return "emerald";
    case "MCA":
      return "amber";
    case "FATF":
      return "primary";
    case "Basel":
      return "cyan";
    case "Gazette":
      return "muted";
    case "Court":
      return "critical";
    default:
      return "muted";
  }
}

export function statusTone(s: string): Tone {
  if (/Completed|Valid$|Resolved|Monitoring/i.test(s)) return "emerald";
  if (/Failed|Invalid|Escalated|Critical|Rejected/i.test(s)) return "critical";
  if (/Pending|Review|Partially|Conflict/i.test(s)) return "amber";
  if (/Progress|Processing|Routing|Interpreting|Generated|Assigned/i.test(s)) return "primary";
  return "muted";
}
