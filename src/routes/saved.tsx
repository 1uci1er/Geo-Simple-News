import { createFileRoute, Link } from "@tanstack/react-router";
import { StoryGrid } from "@/components/stories";
import { useSaved } from "@/lib/settings";

export const Route = createFileRoute("/saved")({
  head: () => ({ meta: [{ title: "Saved · GeoSimple" }] }),
  component: SavedPage,
});

function SavedPage() {
  const items = useSaved((state) => state.items);
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Saved</p>
      <h1 className="mt-2 font-serif text-4xl leading-headline text-ink md:text-5xl">Stories you kept</h1>
      <p className="read mt-3 max-w-prose">
        Bookmarks stay in this browser. They remain here after the headline drops off today’s wire.
      </p>
      {items.length === 0 ? (
        <div className="mt-8 border border-line bg-surface px-5 py-10">
          <p className="font-serif text-2xl text-ink">Nothing saved yet.</p>
          <p className="read mt-2 max-w-prose">Open a dispatch and press Save.</p>
          <Link to="/" className="mt-4 inline-flex min-h-11 items-center font-semibold text-accent">
            Back to the briefing
          </Link>
        </div>
      ) : (
        <div className="mt-8">
          <StoryGrid articles={items} />
        </div>
      )}
    </div>
  );
}
