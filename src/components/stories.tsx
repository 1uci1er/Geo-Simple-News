import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { ArrowUpRight, Bookmark } from "lucide-react";
import { useState } from "react";
import { ExplainPanel } from "@/components/explain";
import { LocalTime, TodayLine } from "@/components/time";
import { Button } from "@/components/ui/button";
import { refreshBriefing } from "@/lib/desk.functions";
import type { Article, Region, Topic } from "@/lib/news/types";
import { REGIONS, TOPICS } from "@/lib/news/types";
import { useDesk, useMergedArticles } from "@/lib/use-desk";
import { useExtras, useSaved, useSettings, type ReadSize } from "@/lib/settings";
import { cn } from "@/lib/cn";
import { Reveal } from "@/components/reveal";

const MARK: Record<Region, string> = {
  "Middle East": "ME",
  Europe: "EU",
  "Asia-Pacific": "AP",
  Americas: "AM",
  Africa: "AF",
  Global: "GL",
};

export function useStories() {
  return useMergedArticles();
}

export function Dateline() {
  const { briefing } = useDesk();
  const articles = useStories();
  const note = useExtras((state) => state.note);
  const router = useRouter();
  const refresh = useServerFn(refreshBriefing);
  const [busy, setBusy] = useState(false);

  async function reload() {
    setBusy(true);
    try {
      await refresh();
      await router.invalidate();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">The desk</p>
        <TodayLine />
      </div>
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
        <p className="tabular-nums">
          {articles.length} dispatches · updated <LocalTime iso={briefing.fetchedAt} />
        </p>
        <Button variant="line" onClick={reload} disabled={busy}>
          {busy ? "Refreshing…" : "Refresh the wire"}
        </Button>
        <ReadSizeControl />
      </div>
      {note ? <p className="w-full text-sm text-muted">{note}</p> : null}
    </div>
  );
}

export function readingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function Kicker({ article }: { article: Article }) {
  const mins = readingMinutes(`${article.title} ${article.summary}`);
  return (
    <p className="text-xs font-semibold uppercase tracking-widest text-accent">
      {article.region}
      {article.topics.length > 0 ? <span className="text-muted"> · {article.topics.join(" · ")}</span> : null}
      <span className="text-muted"> · {mins} min read</span>
    </p>
  );
}

function SaveButton({ article }: { article: Article }) {
  const saved = useSaved((state) => state.items.some((item) => item.id === article.id));
  const toggle = useSaved((state) => state.toggle);
  return (
    <button
      type="button"
      aria-pressed={saved}
      className="inline-flex min-h-11 items-center gap-1 text-ink hover:text-accent"
      onClick={() => toggle(article)}
    >
      <Bookmark className={cn("size-4", saved && "fill-accent text-accent")} aria-hidden="true" />
      {saved ? "Saved" : "Save"}
    </button>
  );
}

function Meta({ article }: { article: Article }) {
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
      <span className="font-semibold text-ink">{article.source}</span>
      <LocalTime iso={article.publishedAt} />
      <SaveButton article={article} />
      <a
        href={article.url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-11 items-center gap-1 font-semibold text-ink hover:text-accent"
      >
        Original
        <ArrowUpRight className="size-4" aria-hidden="true" />
      </a>
    </p>
  );
}

export function StoryImage({
  article,
  className,
}: {
  article: Article;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!article.image || failed) {
    return (
      <div
        className={cn(
          "grid aspect-video place-items-center border border-line bg-chip font-serif text-3xl text-ink",
          className,
        )}
        aria-hidden="true"
      >
        {MARK[article.region]}
      </div>
    );
  }
  return (
    <div className="overflow-hidden">
      <img
        src={article.image}
        alt=""
        className={cn("zoom-img aspect-video w-full object-cover", className)}
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export function LeadStory({ article }: { article: Article }) {
  return (
    <article className="zoom-host rise-in border border-line bg-surface">
      <StoryImage article={article} />
      <div className="px-4 py-5 md:px-6 md:py-6">
        <Kicker article={article} />
        <h2 className="mt-2 break-words font-serif text-4xl leading-headline text-ink md:text-5xl">
          <Link to="/story/$id" params={{ id: article.id }} className="hover:underline hover:decoration-accent hover:underline-offset-4">
            {article.title}
          </Link>
        </h2>
        {article.summary ? (
          <p className="read mt-3 max-w-prose font-serif text-xl">{article.summary}</p>
        ) : null}
        <Meta article={article} />
        <ExplainPanel article={article} />
      </div>
    </article>
  );
}

export function WireList({ articles }: { articles: Article[] }) {
  return (
    <aside className="border border-line bg-surface">
      <div className="border-b border-line px-4 py-3">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-accent">On the wire</h2>
      </div>
      <ol className="divide-y divide-line">
        {articles.map((article, index) => (
          <Reveal as="li" key={article.id} delay={index * 70} className="px-4 py-3">
            <div className="flex gap-3">
              <span className="w-6 shrink-0 pt-1 font-serif text-lg tabular-nums text-accent">{index + 1}</span>
              <div className="min-w-0">
                <Link
                  to="/story/$id"
                  params={{ id: article.id }}
                  className="font-serif text-lg leading-snug break-words text-ink hover:underline hover:decoration-accent hover:underline-offset-4"
                >
                  {article.title}
                </Link>
                <p className="mt-1 text-sm text-muted">
                  {article.source}
                  {article.publishedAt ? (
                    <>
                      {" "}
                      · <LocalTime iso={article.publishedAt} />
                    </>
                  ) : null}
                </p>
              </div>
            </div>
          </Reveal>
        ))}
      </ol>
    </aside>
  );
}

export function StoryCard({ article }: { article: Article }) {
  return (
    <article className="zoom-host border border-line bg-surface transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-ink/40 hover:shadow-[0_18px_40px_-24px_rgb(0_0_0/0.45)]">
      {article.image ? <StoryImage article={article} /> : null}
      <div className="px-5 py-5">
        <Kicker article={article} />
        <h2 className="mt-2.5 break-words font-serif text-2xl leading-snug text-ink">
          <Link
            to="/story/$id"
            params={{ id: article.id }}
            className="hover:underline hover:decoration-accent hover:underline-offset-4"
          >
            {article.title}
          </Link>
        </h2>
        {article.summary ? (
          <p className="read mt-3 line-clamp-4 text-ink/90">{article.summary}</p>
        ) : null}
        <Meta article={article} />
        <ExplainPanel article={article} />
      </div>
    </article>
  );
}

export function StoryGrid({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;
  return (
    <ul className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
      {articles.map((article, index) => (
        <Reveal as="li" key={article.id} delay={(index % 3) * 90}>
          <StoryCard article={article} />
        </Reveal>
      ))}
    </ul>
  );
}

export function RegionBar({ active }: { active: Region | "All" }) {
  const items = ["All", ...REGIONS] as const;
  return (
    <div className="scroller -mx-4 mb-6 px-4">
      <div className="flex w-max gap-2 pb-1">
        {items.map((region) => {
          const on = region === active;
          return (
            <Link
              key={region}
              to="/regions"
              search={{ region }}
              aria-current={on ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center border px-3 text-sm",
                on ? "border-ink bg-ink text-paper" : "border-line bg-surface text-ink hover:bg-chip",
              )}
            >
              {region}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function TopicBar({ active }: { active: Topic | "All" }) {
  const items = ["All", ...TOPICS] as const;
  return (
    <div className="scroller -mx-4 mb-6 px-4">
      <div className="flex w-max gap-2 pb-1">
        {items.map((topic) => {
          const on = topic === active;
          return (
            <Link
              key={topic}
              to="/topics"
              search={{ topic }}
              aria-current={on ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center border px-3 text-sm",
                on ? "border-ink bg-ink text-paper" : "border-line bg-surface text-ink hover:bg-chip",
              )}
            >
              {topic}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function EmptyDesk() {
  const { briefing } = useDesk();
  return (
    <div className="border border-line bg-surface px-5 py-10">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Wires quiet</p>
      <h2 className="mt-2 font-serif text-3xl text-ink">No dispatches came back.</h2>
      <p className="mt-3 max-w-prose text-base leading-relaxed text-muted">
        The public feeds didn’t answer, or nothing matched this filter. Refresh in a moment.
      </p>
      {briefing.sources.some((source) => source.error) ? (
        <ul className="mt-4 space-y-1 text-sm text-muted">
          {briefing.sources
            .filter((source) => source.error)
            .map((source) => (
              <li key={source.id}>
                {source.source}: {source.error}
              </li>
            ))}
        </ul>
      ) : null}
    </div>
  );
}

export function ReadSizeControl() {
  const size = useSettings((state) => state.readSize);
  const set = useSettings((state) => state.set);
  const options: { id: ReadSize; label: string }[] = [
    { id: "s", label: "A−" },
    { id: "m", label: "A" },
    { id: "l", label: "A+" },
  ];
  return (
    <div className="flex border border-line" role="group" aria-label="Text size">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={size === option.id}
          className={cn(
            "min-h-11 min-w-11 px-2 text-sm font-semibold",
            size === option.id ? "bg-ink text-paper" : "bg-surface text-ink",
          )}
          onClick={() => set({ readSize: option.id })}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function RegionHeat({ articles }: { articles: Article[] }) {
  return (
    <div className="scroller -mx-4 mb-4 px-4">
      <ul className="flex w-max gap-2 pb-1">
        {REGIONS.map((region) => {
          const count = articles.filter((article) => article.region === region).length;
          return (
            <li key={region}>
              <Link
                to="/regions"
                search={{ region }}
                className="inline-flex min-h-11 items-center gap-2 border border-line bg-surface px-3 text-sm text-ink hover:-translate-y-0.5 hover:bg-chip"
              >
                {region}
                <span className="font-semibold tabular-nums text-accent">{count}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function SourceBar({
  sources,
  active,
  onChange,
}: {
  sources: string[];
  active: string;
  onChange: (source: string) => void;
}) {
  const items = ["All", ...sources];
  return (
    <div className="scroller -mx-4 mb-6 px-4">
      <div className="flex w-max gap-2 pb-1">
        {items.map((source) => {
          const on = source === active;
          return (
            <button
              key={source}
              type="button"
              aria-pressed={on}
              className={cn(
                "inline-flex min-h-11 items-center border px-3 text-sm",
                on ? "border-ink bg-ink text-paper" : "border-line bg-surface text-ink hover:bg-chip",
              )}
              onClick={() => onChange(source)}
            >
              {source}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function pickLead(articles: Article[]): { lead: Article | null; rest: Article[] } {
  if (articles.length === 0) return { lead: null, rest: [] };
  const pool = articles.slice(0, 8);
  const lead =
    pool.find((article) => article.summary.length > 80 && article.image) ??
    pool.find((article) => article.image) ??
    pool.find((article) => article.summary.length > 80) ??
    articles[0];
  return { lead, rest: articles.filter((article) => article.id !== lead.id) };
}
