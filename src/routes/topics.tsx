import { createFileRoute } from "@tanstack/react-router";
import { EmptyDesk, StoryGrid, TopicBar, useStories } from "@/components/stories";
import { TOPIC_NOTE, TOPICS, type Topic } from "@/lib/news/types";

export const Route = createFileRoute("/topics")({
  validateSearch: (search: Record<string, unknown>) => {
    const topic = typeof search.topic === "string" ? search.topic : "All";
    const allowed = topic === "All" || (TOPICS as readonly string[]).includes(topic);
    return { topic: (allowed ? topic : "All") as Topic | "All" };
  },
  head: () => ({ meta: [{ title: "Topics · GeoSimple" }] }),
  component: TopicsPage,
});

function TopicsPage() {
  const { topic } = Route.useSearch();
  const articles = useStories().filter((article) => topic === "All" || article.topics.includes(topic));
  const note =
    topic === "All"
      ? "Wars, elections, diplomacy, economy, and technology — sorted from the same wire."
      : TOPIC_NOTE[topic];

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Topics</p>
      <h1 className="mt-2 max-w-2xl font-serif text-4xl leading-headline text-ink md:text-5xl">
        {topic === "All" ? "What it’s about" : topic}
      </h1>
      <p className="mt-3 max-w-prose text-lg leading-relaxed text-muted">{note}</p>
      <div className="mt-6">
        <TopicBar active={topic} />
      </div>
      {articles.length === 0 ? <EmptyDesk /> : <StoryGrid articles={articles.slice(0, 24)} />}
    </div>
  );
}
