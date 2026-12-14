import { createFileRoute } from "@tanstack/react-router";
import { EmptyDesk, RegionBar, StoryGrid, useStories } from "@/components/stories";
import { REGION_NOTE, REGIONS, type Region } from "@/lib/news/types";

export const Route = createFileRoute("/regions")({
  validateSearch: (search: Record<string, unknown>) => {
    const region = typeof search.region === "string" ? search.region : "All";
    const allowed = region === "All" || (REGIONS as readonly string[]).includes(region);
    return { region: (allowed ? region : "All") as Region | "All" };
  },
  head: () => ({ meta: [{ title: "Regions · GeoSimple" }] }),
  component: RegionsPage,
});

function RegionsPage() {
  const { region } = Route.useSearch();
  const articles = useStories().filter((article) => region === "All" || article.region === region);
  const note =
    region === "All"
      ? "The same briefing, filed by where it happened."
      : REGION_NOTE[region];

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Regions</p>
      <h1 className="mt-2 max-w-2xl font-serif text-4xl leading-headline text-ink md:text-5xl">
        {region === "All" ? "Where it’s happening" : region}
      </h1>
      <p className="mt-3 max-w-prose text-lg leading-relaxed text-muted">{note}</p>
      <div className="mt-6">
        <RegionBar active={region} />
      </div>
      {articles.length === 0 ? <EmptyDesk /> : <StoryGrid articles={articles.slice(0, 24)} />}
    </div>
  );
}
