import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { StoryGrid } from "@/components/stories";
import { Button } from "@/components/ui/button";
import { askDesk } from "@/lib/desk.functions";
import { readAsk, writeAsk } from "@/lib/explain-cache";
import { rankArticles } from "@/lib/news/rank";
import { useAiReady, useMergedArticles } from "@/lib/use-desk";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search.q === "string" ? search.q.slice(0, 400) : "",
    run: search.run === 1 || search.run === "1" ? 1 : 0,
  }),
  head: () => ({ meta: [{ title: "Search · GeoSimple" }] }),
  component: SearchPage,
});

const EXAMPLES = [
  "What’s happening between China and Taiwan right now?",
  "Explain the Russia-Ukraine situation simply",
  "Why do oil and sanctions show up in the same story?",
  "What is NATO doing this week?",
];

const flying = new Set<string>();

function SearchPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const articles = useMergedArticles();
  const ai = useAiReady();
  const [draft, setDraft] = useState(search.q);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [answer, setAnswer] = useState("");
  const [whyCare, setWhyCare] = useState("");
  const [unsure, setUnsure] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(search.q);
  }, [search.q]);

  const matches = search.q.trim().length > 1 ? rankArticles(articles, search.q, 6) : [];

  async function ask(question: string) {
    const q = question.trim();
    if (q.length < 2 || !ai.ready) return;
    const cached = readAsk(q, ai.provider);
    if (cached) {
      setAnswer(cached.answer);
      setWhyCare(cached.whyCare);
      setUnsure(cached.unsure);
      setStatus("done");
      setError("");
      return;
    }
    setStatus("loading");
    setError("");
    const clips = rankArticles(articles, q, 6).map((article) => ({
      title: article.title,
      source: article.source,
      publishedAt: article.publishedAt,
      summary: article.summary,
      region: article.region,
    }));
    try {
      const result = await askDesk({
        data: { provider: ai.provider, apiKey: ai.apiKey, question: q, clips },
      });
      if (!result.ok) {
        setStatus("error");
        setError(result.error);
        return;
      }
      setAnswer(result.answer);
      setWhyCare(result.whyCare);
      setUnsure(result.unsure);
      setStatus("done");
      writeAsk(q, ai.provider, {
        answer: result.answer,
        whyCare: result.whyCare,
        unsure: result.unsure,
      });
    } catch {
      setStatus("error");
      setError("The desk didn’t answer. Try again.");
    }
  }

  useEffect(() => {
    if (search.run !== 1 || search.q.trim().length < 2 || ai.pending) return;
    const question = search.q.trim();
    const key = `${ai.provider}:${question.toLowerCase()}`;
    void navigate({ to: "/search", search: { q: search.q, run: 0 }, replace: true });
    if (!ai.ready || flying.has(key)) return;
    flying.add(key);
    void ask(question).finally(() => flying.delete(key));
  }, [search.run, search.q, ai.pending, ai.ready, ai.provider, navigate]);

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Search</p>
      <h1 className="mt-2 max-w-2xl font-serif text-4xl leading-headline text-ink md:text-5xl">
        Ask the desk
      </h1>
      <p className="mt-3 max-w-prose text-lg leading-relaxed text-muted">
        Ask in ordinary words. GeoSimple checks today’s wire, then explains in plain English. Nothing is
        sent until you ask.
      </p>
      <form
        className="mt-6 border border-line bg-surface p-3 sm:p-4"
        onSubmit={(event) => {
          event.preventDefault();
          const q = draft.trim();
          if (q.length < 2) return;
          void navigate({ to: "/search", search: { q, run: ai.ready ? 1 : 0 } });
        }}
      >
        <label htmlFor="brain" className="sr-only">
          Question
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="brain"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Explain the Russia-Ukraine situation simply"
            className="min-h-14 w-full flex-1 border border-line bg-paper px-3 font-serif text-xl text-ink outline-none placeholder:text-muted"
          />
          <Button type="submit">{ai.ready ? "Ask" : "Find stories"}</Button>
        </div>
      </form>
      <div className="scroller mt-4">
        <div className="flex w-max gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              className="inline-flex min-h-11 items-center border border-line bg-surface px-3 text-left text-sm text-ink hover:bg-chip"
              onClick={() => {
                setDraft(example);
                void navigate({ to: "/search", search: { q: example, run: ai.ready ? 1 : 0 } });
              }}
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      {search.q ? (
        <section className="mt-8">
          {!ai.pending && !ai.ready ? (
            <p className="mb-4 max-w-prose text-base text-muted">
              {ai.reason} Matching headlines still show below.
            </p>
          ) : null}
          {status === "loading" ? (
            <p className="border border-line bg-surface px-4 py-6 font-serif text-xl text-ink">
              Reading the wire and writing a plain answer…
            </p>
          ) : null}
          {status === "error" ? (
            <p className="border border-line bg-surface px-4 py-6 text-base text-accent">{error}</p>
          ) : null}
          {status === "done" ? (
            <div className="border border-line bg-surface px-4 py-6 md:px-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent">Desk answer</p>
              <p className="read mt-3 max-w-prose">{answer}</p>
              {whyCare ? (
                <>
                  <h2 className="mt-6 text-xs font-semibold uppercase tracking-widest text-accent">
                    Why should I care?
                  </h2>
                  <p className="read mt-2 max-w-prose">{whyCare}</p>
                </>
              ) : null}
              {unsure ? <p className="mt-4 max-w-prose text-base text-muted">{unsure}</p> : null}
              <p className="mt-4 text-sm text-muted">
                Written by {ai.label} using the clips below plus general knowledge. It can be wrong. Open
                the original reporting before you repeat a number.
              </p>
            </div>
          ) : null}
          {matches.length > 0 ? (
            <div className="mt-8">
              <h2 className="mb-4 font-serif text-3xl text-ink">From the wire</h2>
              <StoryGrid articles={matches} />
            </div>
          ) : (
            <p className="mt-6 text-base text-muted">No dispatch on today’s wire matches that closely.</p>
          )}
        </section>
      ) : null}
    </div>
  );
}
