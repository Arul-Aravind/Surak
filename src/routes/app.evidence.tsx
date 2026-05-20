import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { FileText, ShieldCheck, AlertTriangle, XCircle, Sparkles, Upload } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Pill, statusTone } from "@/components/Pill";
import { EVIDENCE, MAPS } from "@/lib/mock-data";
import { API_BASE, fetchApi, patchApi, postApi } from "@/lib/api";
import { Card, CardHead } from "./app.index";
import { toast } from "sonner";

export const Route = createFileRoute("/app/evidence")({
  component: Evidence,
});

function Evidence() {
  const queryClient = useQueryClient();
  const { data: evidenceData } = useQuery({
    queryKey: ["evidence"],
    queryFn: () => fetchApi("/evidence", EVIDENCE),
  });
  const evidence = evidenceData ?? EVIDENCE;
  const { data: maps = MAPS } = useQuery({
    queryKey: ["maps"],
    queryFn: () => fetchApi("/maps", MAPS),
  });
  const [selected, setSelected] = useState<(typeof EVIDENCE)[number] | null>(null);
  const [mapId, setMapId] = useState(MAPS[0].id);
  const [claim, setClaim] = useState(
    "Updated SOP and approval evidence uploaded for Validator review.",
  );
  const [file, setFile] = useState<File | null>(null);
  const [documentPreview, setDocumentPreview] = useState<{ title: string; content: string } | null>(
    null,
  );
  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Choose an evidence file first.");
      const form = new FormData();
      form.append("map_id", mapId);
      form.append("uploaded_by", "A. Iyer");
      form.append("claim", claim);
      form.append("file", file);
      return postApi<(typeof EVIDENCE)[number]>("/evidence/upload", form);
    },
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["evidence"] });
      queryClient.invalidateQueries({ queryKey: ["maps"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setSelected(created);
      setFile(null);
      toast.success("Evidence validated", { description: `${created.file} · ${created.result}` });
    },
    onError: (error) =>
      toast.error("Evidence upload failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });
  const updateMapStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      patchApi(`/maps/${id}/status`, { status }),
    onSuccess: (_updated, { status }) => {
      queryClient.invalidateQueries({ queryKey: ["maps"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("MAP updated", { description: `Status changed to ${status}.` });
    },
    onError: (error) =>
      toast.error("MAP update failed", {
        description: error instanceof Error ? error.message : "Try again.",
      }),
  });

  useEffect(() => {
    if (evidenceData) {
      if (
        evidenceData.length &&
        (!selected || !evidenceData.some((item) => item.id === selected.id))
      ) {
        setSelected(evidenceData[0]);
      }
      if (!evidenceData.length) setSelected(null);
      return;
    }
    if (!selected && evidence.length) {
      setSelected(evidence[0]);
    }
  }, [evidence, evidenceData, selected]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("map_id");
    if (requested && maps.some((map) => map.id === requested)) {
      setMapId(requested);
    } else if (maps.length) {
      setMapId(maps[0].id);
    }
  }, [maps]);

  const openDocumentPreview = async () => {
    if (!selected) return;
    try {
      const response = await fetch(`${API_BASE}/evidence/files/${selected.id}`);
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      setDocumentPreview({ title: selected.file, content: await response.text() });
      toast.success("Document loaded", { description: selected.file });
    } catch (error) {
      toast.error("Document preview failed", {
        description: error instanceof Error ? error.message : "Try again.",
      });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Validator Agent"
        title="Evidence Validation"
        subtitle="Validator inspects uploaded proof against claimed MAP completion using OCR, semantic match and policy reasoning."
        actions={
          <button
            onClick={() => document.getElementById("evidence-file")?.click()}
            className="h-9 rounded-lg bg-primary text-primary-foreground px-3.5 text-xs font-semibold glow-primary inline-flex items-center gap-1.5"
          >
            <Upload className="h-3.5 w-3.5" /> Upload evidence
          </button>
        }
      />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          upload.mutate();
        }}
        className="glass rounded-xl p-3 mb-5 grid grid-cols-1 lg:grid-cols-[220px_1fr_240px_auto] gap-3 items-center"
      >
        <select
          value={mapId}
          onChange={(event) => setMapId(event.target.value)}
          className="h-10 rounded-lg bg-white/5 border border-white/10 px-3 text-xs focus:outline-none"
        >
          {maps.map((m) => (
            <option key={m.id} value={m.id}>
              {m.id} · {m.dept}
            </option>
          ))}
        </select>
        <input
          value={claim}
          onChange={(event) => setClaim(event.target.value)}
          className="h-10 rounded-lg bg-white/5 border border-white/10 px-3 text-xs focus:outline-none"
          placeholder="Evidence claim"
        />
        <input
          id="evidence-file"
          type="file"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="text-xs text-muted-foreground file:mr-3 file:h-9 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:text-foreground"
        />
        <button
          disabled={upload.isPending || !file}
          className="h-10 rounded-lg bg-primary text-primary-foreground px-4 text-xs font-semibold disabled:opacity-50"
        >
          {upload.isPending ? "Validating..." : "Validate"}
        </button>
      </form>

      <div className="grid grid-cols-1 xl:grid-cols-[440px_1fr] gap-5">
        <div className="space-y-3">
          {evidence.map((e, i) => {
            const active = e.id === selected?.id;
            const Icon =
              e.result === "Valid" ? ShieldCheck : e.result === "Invalid" ? XCircle : AlertTriangle;
            const tone =
              e.result === "Valid" ? "emerald" : e.result === "Invalid" ? "critical" : "amber";
            return (
              <motion.button
                key={e.id}
                onClick={() => setSelected(e)}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`w-full text-left rounded-xl glass p-4 transition hover:border-white/20 ${active ? "border-primary/40 bg-primary/5" : ""}`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`h-10 w-10 rounded-lg grid place-items-center shrink-0 ${tone === "emerald" ? "bg-emerald/15 text-emerald" : tone === "critical" ? "bg-critical/15 text-critical" : "bg-amber/15 text-amber"}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Pill tone={statusTone(e.result)}>{e.result}</Pill>
                      <span className="text-[11px] text-muted-foreground font-mono ml-auto">
                        {e.id}
                      </span>
                    </div>
                    <div className="font-medium text-sm truncate">{e.file}</div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {e.map} · {e.size}
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {selected ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 h-fit">
            <Card>
              <CardHead
                title="Document Preview"
                subtitle={selected.file}
                right={<Pill tone="muted">{selected.size}</Pill>}
              />
              <div className="mt-4 rounded-lg border border-white/8 bg-black/40 aspect-[3/4] relative overflow-hidden">
                <div className="absolute inset-0 grid-bg opacity-30" />
                <div className="relative p-5 h-full flex flex-col">
                  <FileText className="h-8 w-8 text-muted-foreground mb-3" />
                  <div className="font-display font-semibold text-sm">{selected.file}</div>
                  <div className="text-[10px] text-muted-foreground mt-1">
                    Apex Bank Compliance Division · Confidential
                  </div>
                  <div className="mt-4 space-y-2">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-2 rounded shimmer"
                        style={{ width: `${60 + ((i * 7) % 40)}%` }}
                      />
                    ))}
                  </div>
                  <div className="mt-auto text-[10px] text-muted-foreground font-mono">
                    page 1 / 14
                  </div>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={openDocumentPreview}
                  className="flex-1 h-9 rounded-lg bg-white/5 border border-white/10 text-xs"
                >
                  Open full document
                </button>
                <button
                  onClick={() => {
                    const note = window.prompt("Add an audit annotation for this evidence:");
                    if (note?.trim())
                      toast.success("Annotation added", { description: note.trim() });
                  }}
                  className="h-9 px-3 rounded-lg bg-white/5 border border-white/10 text-xs"
                >
                  Annotate
                </button>
              </div>
            </Card>

            <Card>
              <CardHead
                title="AI Reasoning · Validator"
                subtitle="Why this evidence got this verdict"
                right={
                  <Pill tone="primary" dot>
                    <Sparkles className="h-3 w-3" /> {selected.conf}% conf.
                  </Pill>
                }
              />

              <div className="mt-4 space-y-4">
                <Block label="Claim">{selected.claim}</Block>
                <Block label="Related MAP" mono>
                  {selected.map}
                </Block>
                <Block label="Verdict">
                  <Pill tone={statusTone(selected.result)} dot>
                    {selected.result}
                  </Pill>
                </Block>
                <Block label="Issue / Gap">
                  <span className={selected.issue === "—" ? "text-emerald" : "text-amber"}>
                    {selected.issue}
                  </span>
                </Block>

                <Block label="Validator Steps">
                  <ol className="space-y-1.5 text-sm">
                    {(selected.result === "Valid"
                      ? [
                          "OCR extracted uploaded evidence and indexed proof markers",
                          `Semantic-matched evidence against ${selected.map} requirements`,
                          "Confirmed required approval, screenshot, and SOP references",
                          "Marked evidence closure-ready for reviewer confirmation",
                        ]
                      : [
                          "OCR extracted uploaded evidence and indexed proof markers",
                          `Semantic-matched evidence against ${selected.map} requirements`,
                          "Cross-checked required proof artifacts against the MAP checklist",
                          "Returned missing evidence and next-action guidance",
                        ]
                    ).map((s, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-primary font-mono">{i + 1}.</span>
                        <span className="text-foreground/85">{s}</span>
                      </li>
                    ))}
                  </ol>
                </Block>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() =>
                      updateMapStatus.mutate({ id: selected.map, status: "Evidence Pending" })
                    }
                    disabled={updateMapStatus.isPending}
                    className="flex-1 h-10 rounded-lg bg-primary text-primary-foreground text-sm font-semibold glow-primary disabled:opacity-60"
                  >
                    Request additional evidence
                  </button>
                  <button
                    onClick={() =>
                      updateMapStatus.mutate({ id: selected.map, status: "Validation Failed" })
                    }
                    disabled={updateMapStatus.isPending}
                    className="h-10 px-4 rounded-lg bg-amber/10 border border-amber/30 text-amber text-sm disabled:opacity-60"
                  >
                    Escalate
                  </button>
                </div>
              </div>
            </Card>
          </div>
        ) : (
          <Card>
            <CardHead
              title="No Evidence Yet"
              subtitle="Upload a file above to run Validator against the selected MAP."
            />
            <div className="mt-4 rounded-lg border border-white/8 bg-black/30 p-8 text-sm text-muted-foreground">
              The evidence queue is empty. Choose a MAP, select a sample file from{" "}
              <span className="font-mono">data/sample_evidence</span>, and click Validate.
            </div>
          </Card>
        )}
      </div>
      {documentPreview && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm p-4 md:p-8">
          <div className="mx-auto max-w-4xl h-full rounded-2xl glass-strong border border-white/10 flex flex-col overflow-hidden">
            <header className="h-14 px-5 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-display font-semibold truncate">{documentPreview.title}</div>
                <div className="text-[11px] text-muted-foreground">
                  Full evidence preview · Validator source file
                </div>
              </div>
              <button
                onClick={() => setDocumentPreview(null)}
                className="h-9 px-3 rounded-lg bg-white/5 border border-white/10 text-xs"
              >
                Close
              </button>
            </header>
            <pre className="flex-1 overflow-auto scrollbar-thin p-5 text-xs leading-relaxed whitespace-pre-wrap bg-black/35">
              {documentPreview.content}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

function Block({
  label,
  children,
  mono = false,
}: {
  label: string;
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-[0.18em] text-primary/80 mb-1.5">{label}</div>
      <div className={`text-sm text-foreground/90 ${mono ? "font-mono" : ""}`}>{children}</div>
    </div>
  );
}
