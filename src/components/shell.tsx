import { Link, useRouterState } from "@tanstack/react-router";
import { Bookmark, Globe, Moon, Sun } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { Reveal } from "@/components/reveal";
import { fetchKeyedNews } from "@/lib/desk.functions";
import { applyTheme, useExtras, useHydrated, useSaved, useSettings } from "@/lib/settings";
import { useDesk, useMergedArticles } from "@/lib/use-desk";

const navLink =
  "relative inline-flex min-h-11 shrink-0 items-center px-3 text-sm text-muted hover:text-ink data-[status=active]:text-ink after:absolute after:inset-x-3 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-accent-bg after:transition-transform after:duration-300 hover:after:scale-x-100 data-[status=active]:after:scale-x-100";

const mobileNav =
  "inline-flex min-h-11 items-center justify-center px-1 text-center text-sm text-muted data-[status=active]:text-ink data-[status=active]:underline data-[status=active]:decoration-accent data-[status=active]:underline-offset-8";

export function Shell({ children }: { children: ReactNode }) {
  const { briefing } = useDesk();
  const theme = useSettings((state) => state.theme);
  const readSize = useSettings((state) => state.readSize);
  const set = useSettings((state) => state.set);
  const hydrated = useHydrated();
  const newsApiKey = useSettings((state) => state.newsApiKey);
  const gnewsKey = useSettings((state) => state.gnewsKey);
  const setArticles = useExtras((state) => state.setArticles);
  const setNote = useExtras((state) => state.setNote);
  const savedCount = useSaved((state) => state.items.length);
  const ticker = useMergedArticles().slice(0, 12);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    if (!hydrated) return;
    applyTheme(theme);
    document.documentElement.dataset.read = readSize;
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [hydrated, theme, readSize]);

  useEffect(() => {
    if (!hydrated) return;
    const newsKey = newsApiKey.trim();
    const gKey = gnewsKey.trim();
    if (!newsKey && !gKey) {
      setArticles([]);
      setNote("");
      return;
    }
    let cancel = false;
    fetchKeyedNews({ data: { newsApiKey: newsKey, gnewsKey: gKey } })
      .then((result) => {
        if (cancel) return;
        setArticles(result.articles);
        setNote(result.note);
      })
      .catch(() => {
        if (!cancel) setNote("Your extra news keys could not be reached. The public wires are still on.");
      });
    return () => {
      cancel = true;
    };
  }, [hydrated, newsApiKey, gnewsKey, setArticles, setNote]);

  const dark =
    hydrated &&
    (theme === "dark" ||
      (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches));

  const failed = briefing.sources.filter((source) => !source.ok).length;
  const live = [...new Set(briefing.sources.filter((source) => source.ok).map((source) => source.source))];

  return (
    <div className="min-h-screen">
      <a href="#content" className="skip">
        Skip to briefing
      </a>
      <header className="header-in sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:py-4">
          <Link to="/" className="group flex min-h-11 items-center gap-3">
            <span className="relative grid size-10 place-items-center border border-ink text-ink transition-transform duration-500 group-hover:rotate-[8deg]">
              <Globe className="size-5 transition-transform duration-700 group-hover:rotate-180" strokeWidth={1.5} aria-hidden="true" />
              <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent-bg" />
            </span>
            <span>
              <span className="block font-serif text-2xl leading-none tracking-tight text-ink">GeoSimple</span>
              <span className="mt-1 hidden text-xs font-semibold uppercase tracking-widest text-muted sm:block">
                World affairs, in plain English
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-1">
            <nav className="hidden items-center md:flex" aria-label="Sections">
              <Link to="/" activeOptions={{ exact: true }} className={navLink}>
                Home
              </Link>
              <Link to="/regions" search={{ region: "All" }} className={navLink}>
                Regions
              </Link>
              <Link to="/topics" search={{ topic: "All" }} className={navLink}>
                Topics
              </Link>
              <Link to="/search" search={{ q: "", run: 0 }} className={navLink}>
                Search
              </Link>
              <Link to="/saved" className={navLink}>
                Saved
              </Link>
              <Link to="/settings" className={navLink}>
                Settings
              </Link>
            </nav>
            <Link
              to="/saved"
              aria-label={savedCount > 0 ? `Saved stories, ${savedCount}` : "Saved stories"}
              className="relative grid size-11 place-items-center border border-line text-ink md:hidden"
            >
              <Bookmark className="size-4" aria-hidden="true" />
              {savedCount > 0 ? (
                <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center bg-accent-bg px-1 text-xs font-semibold text-accent-fg">
                  {savedCount > 9 ? "9+" : savedCount}
                </span>
              ) : null}
            </Link>
            <button
              type="button"
              className="grid size-11 place-items-center border border-line text-ink"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              onClick={() => set({ theme: dark ? "light" : "dark" })}
            >
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
          </div>
        </div>
        <nav className="grid grid-cols-5 border-t border-line md:hidden" aria-label="Sections">
          <Link to="/" activeOptions={{ exact: true }} className={mobileNav}>
            Home
          </Link>
          <Link to="/regions" search={{ region: "All" }} className={mobileNav}>
            Regions
          </Link>
          <Link to="/topics" search={{ topic: "All" }} className={mobileNav}>
            Topics
          </Link>
          <Link to="/search" search={{ q: "", run: 0 }} className={mobileNav}>
            Search
          </Link>
          <Link to="/settings" className={mobileNav}>
            Settings
          </Link>
        </nav>
        <div className="h-0.5 bg-accent-bg" />
      </header>
      {ticker.length > 0 ? (
        <div className="ticker border-b border-line bg-surface">
          <div className="ticker-track">
            {[0, 1].map((copy) => (
              <p key={copy} data-copy={copy} className="flex shrink-0 items-center gap-4 px-4 py-2 text-sm whitespace-nowrap text-ink">
                <span className="font-semibold uppercase tracking-widest text-accent">Latest</span>
                {ticker.map((article) => (
                  <Link key={`${copy}-${article.id}`} to="/story/$id" params={{ id: article.id }} className="shrink-0 hover:underline">
                    {article.title}
                  </Link>
                ))}
              </p>
            ))}
          </div>
        </div>
      ) : null}
      <main key={pathname} id="content" className="page-in mx-auto max-w-6xl px-4 py-6 md:py-8">
        {children}
      </main>
      <footer className="mt-12 border-t border-line bg-surface/60">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <Reveal className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl text-sm leading-relaxed text-muted">
              <p>
                GeoSimple reads public wires
                {live.length > 0 ? ` (${live.join(", ")})` : ""} and explains them only when you ask. It does
                not write the news.
                {failed > 0 ? ` ${failed} ${failed === 1 ? "wire" : "wires"} didn’t answer on this refresh.` : ""}
              </p>
              <p className={pathname === "/settings" ? "mt-2 text-ink" : "mt-2"}>Keys stay in this browser.</p>
            </div>

            <div className="flex items-center gap-4 border border-line bg-paper px-4 py-3">
              <img
                src="/creator.jpg"
                alt="Aditya Solanki"
                className="size-14 shrink-0 border border-line object-cover object-top"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-accent">
                  Created by
                </p>
                <p className="font-serif text-lg leading-tight text-ink">Aditya Solanki</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs font-semibold">
                  <a
                    href="https://github.com/1uci1er"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-ink underline decoration-line underline-offset-4 hover:text-accent hover:decoration-accent"
                  >
                    GitHub
                  </a>
                  <span className="text-line">·</span>
                  <a
                    href="https://instagram.com/1uci1er.sh"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-ink underline decoration-line underline-offset-4 hover:text-accent hover:decoration-accent"
                  >
                    Instagram
                  </a>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </footer>
    </div>
  );
}
