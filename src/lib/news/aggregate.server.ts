import { classifyRegion, classifyTopics } from "./classify";
import { parseFeed } from "./parse";
import { articleId, clip, mergeArticles } from "./text";
import type { Article, Briefing, Feed, FeedHealth, Region, Topic } from "./types";

const FEEDS: Feed[] = [
  {
    id: "bbc-world",
    source: "BBC News",
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
    hint: null,
    scoped: false,
  },
  {
    id: "bbc-me",
    source: "BBC News",
    url: "https://feeds.bbci.co.uk/news/world/middle_east/rss.xml",
    hint: "Middle East",
    scoped: true,
  },
  {
    id: "bbc-eu",
    source: "BBC News",
    url: "https://feeds.bbci.co.uk/news/world/europe/rss.xml",
    hint: "Europe",
    scoped: true,
  },
  {
    id: "bbc-as",
    source: "BBC News",
    url: "https://feeds.bbci.co.uk/news/world/asia/rss.xml",
    hint: "Asia-Pacific",
    scoped: true,
  },
  {
    id: "bbc-af",
    source: "BBC News",
    url: "https://feeds.bbci.co.uk/news/world/africa/rss.xml",
    hint: "Africa",
    scoped: true,
  },
  {
    id: "bbc-am",
    source: "BBC News",
    url: "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml",
    hint: "Americas",
    scoped: true,
  },
  {
    id: "aj",
    source: "Al Jazeera",
    url: "https://www.aljazeera.com/xml/rss/all.xml",
    hint: null,
    scoped: false,
  },
  {
    id: "f24",
    source: "France 24",
    url: "https://www.france24.com/en/rss",
    hint: null,
    scoped: false,
  },
  {
    id: "dw",
    source: "Deutsche Welle",
    url: "https://rss.dw.com/rdf/rss-en-world",
    hint: null,
    scoped: false,
  },
  {
    id: "gn",
    source: "Google News",
    url: `https://news.google.com/rss/search?q=${encodeURIComponent("geopolitics OR diplomacy OR sanctions OR ceasefire when:3d")}&hl=en-US&gl=US&ceid=US:en`,
    hint: null,
    scoped: false,
  },
];

const TTL_MS = 2 * 60 * 1000;

let cache: { at: number; data: Briefing } | null = null;
let inflight: Promise<Briefing> | null = null;
const keyedCache = new Map<string, { at: number; articles: Article[]; note: string }>();

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      Accept: "application/rss+xml, application/xml, text/xml, */*",
      "User-Agent": "GeoSimple/1.0 (world affairs desk)",
    },
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

async function loadFeed(feed: Feed): Promise<{ health: FeedHealth; articles: Article[] }> {
  try {
    const xml = await fetchText(feed.url);
    const articles = parseFeed(xml, feed);
    return { health: { id: feed.id, source: feed.source, ok: true, count: articles.length }, articles };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read this wire";
    return {
      health: { id: feed.id, source: feed.source, ok: false, count: 0, error: message.slice(0, 140) },
      articles: [],
    };
  }
}

async function buildBriefing(): Promise<Briefing> {
  const results = await Promise.all(FEEDS.map((feed) => loadFeed(feed)));
  const articles = mergeArticles(results.map((result) => result.articles)).slice(0, 80);
  return {
    articles,
    fetchedAt: new Date().toISOString(),
    sources: results.map((result) => result.health),
  };
}

export async function loadBriefing(force = false): Promise<Briefing> {
  if (!force && cache && Date.now() - cache.at < TTL_MS) return cache.data;
  if (!force && inflight) return inflight;
  const pending = buildBriefing()
    .then((data) => {
      cache = { at: Date.now(), data };
      inflight = null;
      return data;
    })
    .catch((error) => {
      inflight = null;
      throw error;
    });
  inflight = pending;
  return pending;
}

function asRegion(value: string): Region {
  const known = ["Middle East", "Europe", "Asia-Pacific", "Americas", "Africa", "Global"] as const;
  return (known as readonly string[]).includes(value) ? (value as Region) : "Global";
}

function asTopics(text: string): Topic[] {
  return classifyTopics(text);
}

function scrub(message: string, secret: string): string {
  const cleaned = secret ? message.split(secret).join("…") : message;
  return cleaned.replace(/apiKey=[^&\s]+/gi, "apiKey=…").slice(0, 180);
}

function toArticle(input: {
  title: string;
  summary: string;
  url: string;
  source: string;
  publishedAt: string;
  image: string | null;
}): Article | null {
  const title = input.title.trim();
  const url = input.url.trim();
  if (!title || !url.startsWith("http")) return null;
  const summary = clip(input.summary.trim(), 420);
  const blob = `${title} ${summary}`;
  let publishedAt = "";
  const time = Date.parse(input.publishedAt);
  if (!Number.isNaN(time)) publishedAt = new Date(time).toISOString();
  return {
    id: articleId(url),
    title: title.slice(0, 240),
    summary: summary.length < 40 ? "" : summary,
    source: input.source.slice(0, 80) || "Wire",
    url,
    publishedAt,
    region: asRegion(classifyRegion(blob, null)),
    topics: asTopics(blob),
    image: input.image && input.image.startsWith("http") ? input.image : null,
  };
}

async function fromNewsApi(key: string): Promise<{ articles: Article[]; error?: string }> {
  const url = new URL("https://newsapi.org/v2/everything");
  url.searchParams.set("q", "geopolitics OR diplomacy OR sanctions OR ceasefire");
  url.searchParams.set("language", "en");
  url.searchParams.set("sortBy", "publishedAt");
  url.searchParams.set("pageSize", "20");
  url.searchParams.set("apiKey", key);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const body = await response.text();
    if (!response.ok) return { articles: [], error: `NewsAPI: ${scrub(body, key)}` };
    const parsed = JSON.parse(body) as {
      articles?: {
        title?: string;
        description?: string | null;
        url?: string;
        urlToImage?: string | null;
        publishedAt?: string;
        source?: { name?: string };
      }[];
    };
    const articles = (parsed.articles ?? [])
      .map((item) =>
        toArticle({
          title: item.title ?? "",
          summary: item.description ?? "",
          url: item.url ?? "",
          source: item.source?.name || "NewsAPI",
          publishedAt: item.publishedAt ?? "",
          image: item.urlToImage ?? null,
        }),
      )
      .filter((item): item is Article => item !== null);
    return { articles };
  } catch (error) {
    const message = error instanceof Error ? error.message : "request failed";
    return { articles: [], error: `NewsAPI: ${scrub(message, key)}` };
  }
}

async function fromGNews(key: string): Promise<{ articles: Article[]; error?: string }> {
  const url = new URL("https://gnews.io/api/v4/search");
  url.searchParams.set("q", "geopolitics OR diplomacy");
  url.searchParams.set("lang", "en");
  url.searchParams.set("max", "15");
  url.searchParams.set("apikey", key);
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const body = await response.text();
    if (!response.ok) return { articles: [], error: `GNews: ${scrub(body, key)}` };
    const parsed = JSON.parse(body) as {
      articles?: {
        title?: string;
        description?: string | null;
        url?: string;
        image?: string | null;
        publishedAt?: string;
        source?: { name?: string };
      }[];
    };
    const articles = (parsed.articles ?? [])
      .map((item) =>
        toArticle({
          title: item.title ?? "",
          summary: item.description ?? "",
          url: item.url ?? "",
          source: item.source?.name || "GNews",
          publishedAt: item.publishedAt ?? "",
          image: item.image ?? null,
        }),
      )
      .filter((item): item is Article => item !== null);
    return { articles };
  } catch (error) {
    const message = error instanceof Error ? error.message : "request failed";
    return { articles: [], error: `GNews: ${scrub(message, key)}` };
  }
}

function hashSecret(value: string): string {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export async function loadKeyedNews(newsApiKey: string, gnewsKey: string): Promise<{
  articles: Article[];
  note: string;
}> {
  const newsKey = newsApiKey.trim().slice(0, 200);
  const gKey = gnewsKey.trim().slice(0, 200);
  if (!newsKey && !gKey) return { articles: [], note: "" };
  const cacheKey = `${hashSecret(newsKey)}:${hashSecret(gKey)}`;
  const hit = keyedCache.get(cacheKey);
  if (hit && Date.now() - hit.at < TTL_MS) return { articles: hit.articles, note: hit.note };
  const empty: { articles: Article[]; error?: string } = { articles: [] };
  const [news, gnews] = await Promise.all([
    newsKey ? fromNewsApi(newsKey) : Promise.resolve(empty),
    gKey ? fromGNews(gKey) : Promise.resolve(empty),
  ]);
  const articles = mergeArticles([news.articles, gnews.articles]).slice(0, 30);
  const notes = [news.error, gnews.error].filter(Boolean);
  const note =
    notes.length > 0
      ? notes.join(" ")
      : articles.length > 0
        ? `Added ${articles.length} pieces from your news keys.`
        : "";
  const result = { articles, note: note.slice(0, 280) };
  keyedCache.set(cacheKey, { at: Date.now(), ...result });
  return result;
}
