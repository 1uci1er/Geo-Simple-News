import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { explainArticle } from "@/lib/desk.functions";
import { readExplain, writeExplain } from "@/lib/explain-cache";
import type { Article } from "@/lib/news/types";
import { useAiReady } from "@/lib/use-desk";
import { cn } from "@/lib/cn";

export function ExplainPanel({ article, defaultOpen = false }: { article: Article; defaultOpen?: boolean }) {
  const panelId = useId();
  const explain = useServerFn(explainArticle);
  const ai = useAiReady();
  const [open, setOpen] = useState(defaultOpen);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [explanation, setExplanation] = useState("");
  const [whyCare, setWhyCare] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (ai.pending) return;
    const hit = readExplain(article.id, ai.provider);
    if (hit) {
      setExplanation(hit.explanation);
      setWhyCare(hit.whyCare);
      setStatus("done");
      setError("");
      return;
    }
    setExplanation("");
    setWhyCare("");
    setStatus("idle");
  }, [ai.pending, ai.provider, article.id]);

  async function run() {
    if (!ai.ready || status === "loading") return;
    setStatus("loading");
    setError("");
    try {
      const result = await explain({
        data: {
          provider: ai.provider,
          apiKey: ai.apiKey,
          article: {
            id: article.id,
            title: article.title,
            summary: article.summary,
            source: article.source,
            publishedAt: article.publishedAt,
            region: article.region,
            url: article.url,
            topics: article.topics,
            image: article.image,
          },
        },
      });
      if (!result.ok) {
        setStatus("error");
        setError(result.error);
        return;
      }
      setExplanation(result.explanation);
      setWhyCare(result.whyCare);
      setStatus("done");
      writeExplain(article.id, ai.provider, {
        explanation: result.explanation,
        whyCare: result.whyCare,
      });
    } catch {
      setStatus("error");
      setError("The explanation didn’t come back. Try again.");
    }
  }

  return (
    <div className="mt-4 border-t border-line pt-3">
      <button
        type="button"
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="text-xs font-semibold uppercase tracking-widest text-accent">
          Simple explanation
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open ? (
        <div id={panelId} className="rise mt-3 bg-chip px-4 py-4">
          {status === "done" ? (
            <div className="max-w-prose">
              <h3 className="font-serif text-xl leading-snug text-ink">Explain like I’m 15</h3>
              <p className="read mt-2">{explanation}</p>
              {whyCare ? (
                <>
                  <h4 className="mt-4 text-xs font-semibold uppercase tracking-widest text-accent">
                    Why should I care?
                  </h4>
                  <p className="read mt-2">{whyCare}</p>
                </>
              ) : null}
              <p className="mt-3 text-sm text-muted">
                Written by {ai.label} from the wire summary. Not a substitute for the original report.
              </p>
            </div>
          ) : (
            <div className="max-w-prose">
              <h3 className="font-serif text-xl leading-snug text-ink">Explain like I’m 15</h3>
              <p className="mt-2 text-base leading-relaxed text-muted">
                What happened, why it matters, and who the main players are — in a few plain sentences.
                This runs only when you ask.
              </p>
              {ai.pending ? (
                <p className="mt-3 text-sm text-muted">Checking which model is connected…</p>
              ) : ai.ready ? (
                <Button className="mt-4" onClick={run} disabled={status === "loading"}>
                  {status === "loading" ? "Writing…" : `Explain with ${ai.label}`}
                </Button>
              ) : (
                <Button asChild variant="line" className="mt-4">
                  <Link to="/settings">Add an AI key</Link>
                </Button>
              )}
              {ai.reason && !ai.ready && !ai.pending ? (
                <p className="mt-3 text-sm text-muted">{ai.reason}</p>
              ) : null}
              {status === "error" ? <p className="mt-3 text-sm text-accent">{error}</p> : null}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
