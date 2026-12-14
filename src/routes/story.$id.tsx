import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { ExplainPanel } from "@/components/explain";
import { LocalTime } from "@/components/time";
import { StoryCard, StoryImage, useStories } from "@/components/stories";
import { getBriefing } from "@/lib/desk.functions";

export const Route = createFileRoute("/story/$id")({
  loader: async ({ params }) => {
    const briefing = await getBriefing();
    return { article: briefing.articles.find((item) => item.id === params.id) ?? null };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData?.article
          ? `${loaderData.article.title} · GeoSimple`
          : "Dispatch · GeoSimple",
      },
    ],
  }),
  component: StoryPage,
});

function StoryPage() {
  const { id } = Route.useParams();
  const fromLoader = Route.useLoaderData().article;
  const articles = useStories();
  const article = articles.find((item) => item.id === id) ?? fromLoader;
  if (!article) {
    return (
      <div className="py-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">Missing dispatch</p>
        <h1 className="mt-2 font-serif text-4xl text-ink">This story has left the current briefing.</h1>
        <Link to="/" className="mt-6 inline-flex min-h-11 items-center text-accent">
          Back to the desk
        </Link>
      </div>
    );
  }
  const related = articles
    .filter((item) => item.id !== article.id && item.region === article.region)
    .slice(0, 3);

  return (
    <article>
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="mb-5 inline-flex min-h-10 items-center text-xs font-semibold uppercase tracking-widest text-muted hover:text-accent"
        >
          ← Back to the desk
        </Link>
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">
          {article.region}
          {article.topics.length > 0 ? ` · ${article.topics.join(" · ")}` : ""}
        </p>
        <h1 className="mt-2.5 break-words font-serif text-4xl leading-headline text-ink md:text-5xl">
          {article.title}
        </h1>
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line pb-4 text-sm text-muted">
          <span className="font-semibold text-ink">{article.source}</span>
          <LocalTime iso={article.publishedAt} />
          <a
            href={article.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-semibold text-ink hover:text-accent"
          >
            Read the original
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </a>
        </p>
        <div className="mt-6">
          <StoryImage article={article} />
        </div>
        {article.summary ? (
          <div className="mt-8 border-l-2 border-accent pl-5">
            <p className="read max-w-prose font-serif text-xl">{article.summary}</p>
          </div>
        ) : (
          <p className="mt-6 max-w-prose text-base text-muted">
            This wire didn’t include a summary. The original report has the full piece.
          </p>
        )}
        <div className="mt-6">
          <ExplainPanel article={article} defaultOpen />
        </div>
      </div>
      {related.length > 0 ? (
        <section className="mt-14 border-t border-line pt-8">
          <h2 className="mb-5 font-serif text-3xl text-ink">Also in {article.region}</h2>
          <ul className="grid items-start gap-6 md:grid-cols-3">
            {related.map((item) => (
              <li key={item.id}>
                <StoryCard article={item} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
