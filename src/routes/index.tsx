import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Fragment, useState, type CSSProperties } from "react";
import { Reveal } from "@/components/reveal";
import { Dateline, EmptyDesk, LeadStory, pickLead, RegionHeat, SourceBar, StoryGrid, useStories, WireList } from "@/components/stories";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Home,
});

function HeroWords({ text, accentFrom }: { text: string; accentFrom: number }) {
  return (
    <>
      {text.split(" ").map((word, index) => (
        <Fragment key={index}>
          <span className="hero-mask">
            <span
              className={`hero-word${index >= accentFrom ? " text-accent" : ""}`}
              style={{ "--i": index } as CSSProperties}
            >
              {word}
            </span>
          </span>{" "}
        </Fragment>
      ))}
    </>
  );
}

function Home() {
  const articles = useStories();
  const [source, setSource] = useState("All");
  const sources = [...new Set(articles.map((article) => article.source))].slice(0, 8);
  const visible = source === "All" ? articles : articles.filter((article) => article.source === source);
  const { lead, rest } = pickLead(visible);
  const wire = rest.slice(0, 5);
  const grid = rest.slice(5, 17);
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");

  return (
    <div>
      <section className="relative mb-10 overflow-hidden border-b border-line pb-10 pt-4 md:pt-10">
        <div className="hero-glow" aria-hidden="true" />
        <p className="hero-fade font-mono text-xs font-medium uppercase tracking-widest text-accent" style={{ "--i": 0 } as CSSProperties}>
          01 / Live briefing
        </p>
        <h1 className="mt-4 font-serif text-5xl font-bold leading-[0.98] tracking-tight text-ink md:text-[min(5vw,4rem)] md:whitespace-nowrap">
          <HeroWords text="World affairs, in Plain English." accentFrom={3} />
        </h1>
        <p className="hero-fade mt-6 max-w-xl text-lg text-muted" style={{ "--i": 6 } as CSSProperties}>
          The latest from the public wires, sorted by region and topic. Ask the desk and get it explained without the jargon.
        </p>
      </section>
      <Dateline />
      <RegionHeat articles={articles} />
      <SourceBar sources={sources} active={source} onChange={setSource} />
      <form
        className="rise-in mb-8 border border-line bg-surface p-4 transition-shadow duration-300 focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-accent-bg)_30%,transparent)]"
        onSubmit={(event) => {
          event.preventDefault();
          const q = question.trim();
          if (q.length < 2) return;
          void navigate({ to: "/search", search: { q, run: 1 } });
        }}
      >
        <label htmlFor="desk-ask" className="text-xs font-semibold uppercase tracking-widest text-accent">
          Ask the desk
        </label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            id="desk-ask"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="What’s happening between China and Taiwan right now?"
            className="min-h-12 w-full flex-1 border border-line bg-paper px-3 font-serif text-lg text-ink outline-none placeholder:text-muted"
          />
          <Button type="submit">Ask</Button>
        </div>
      </form>
      {!lead ? (
        <EmptyDesk />
      ) : (
        <>
          <div className="grid items-start gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <LeadStory article={lead} />
            </div>
            <div className="lg:col-span-5">{wire.length > 0 ? <WireList articles={wire} /> : null}</div>
          </div>
          {grid.length > 0 ? (
            <section className="mt-12">
              <Reveal>
                <p className="font-mono text-xs font-medium uppercase tracking-widest text-accent">02 / The wire</p>
                <h2 className="mb-6 mt-2 font-serif text-4xl font-bold tracking-tight text-ink md:text-5xl">More from the wire</h2>
              </Reveal>
              <StoryGrid articles={grid} />
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
