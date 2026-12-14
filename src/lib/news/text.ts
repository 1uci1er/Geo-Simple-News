import type { Article, Region, Topic } from "./types";

export function articleId(url: string): string {
  let key = url.trim();
  try {
    const parsed = new URL(key);
    parsed.hash = "";
    if (!parsed.hostname.includes("news.google.com")) parsed.search = "";
    key = parsed.toString();
  } catch {
    /* keep raw */
  }
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function normTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .slice(0, 96);
}

function richness(article: Article): number {
  let score = Math.min(article.summary.length, 400);
  if (article.image) score += 50;
  if (!article.url.includes("news.google.com")) score += 80;
  if (article.region !== "Global") score += 10;
  return score;
}

function preferUrl(a: Article, b: Article): string {
  const aGoogle = a.url.includes("news.google.com");
  const bGoogle = b.url.includes("news.google.com");
  if (aGoogle !== bGoogle) return aGoogle ? b.url : a.url;
  return richness(a) >= richness(b) ? a.url : b.url;
}

export function mergePair(a: Article, b: Article): Article {
  const primary = richness(a) >= richness(b) ? a : b;
  const secondary = primary === a ? b : a;
  const topics = [...new Set<Topic>([...primary.topics, ...secondary.topics])].slice(0, 3);
  const region: Region =
    primary.region !== "Global" ? primary.region : secondary.region;
  const publishedAt =
    Date.parse(primary.publishedAt) >= Date.parse(secondary.publishedAt)
      ? primary.publishedAt
      : secondary.publishedAt;
  return {
    ...primary,
    summary: primary.summary.length >= secondary.summary.length ? primary.summary : secondary.summary,
    image: primary.image ?? secondary.image,
    url: preferUrl(primary, secondary),
    source: primary.source === "Google News" ? secondary.source : primary.source,
    region,
    topics,
    publishedAt: Number.isNaN(Date.parse(publishedAt)) ? primary.publishedAt : publishedAt,
  };
}

export function mergeArticles(groups: Article[][]): Article[] {
  const map = new Map<string, Article>();
  for (const group of groups) {
    for (const article of group) {
      const key = normTitle(article.title);
      if (!key) continue;
      const prev = map.get(key);
      map.set(key, prev ? mergePair(prev, article) : article);
    }
  }
  return [...map.values()].sort((a, b) => {
    const ta = Date.parse(a.publishedAt);
    const tb = Date.parse(b.publishedAt);
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });
}

export function decodeEntities(value: string): string {
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (full, ent: string) => {
    const key = ent.toLowerCase();
    if (key.startsWith("#x")) {
      const cp = Number.parseInt(key.slice(2), 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    if (key.startsWith("#")) {
      const cp = Number.parseInt(key.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : full;
    }
    const named: Record<string, string> = {
      amp: "&",
      lt: "<",
      gt: ">",
      quot: '"',
      apos: "'",
      nbsp: " ",
    };
    return named[key] ?? full;
  });
}

export function cleanText(raw: string): string {
  let text = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  text = decodeEntities(text);
  text = text.replace(/<[^>]+>/g, " ");
  text = decodeEntities(text);
  return text.replace(/\s+/g, " ").trim();
}

export function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const slice = text.slice(0, max);
  const cut = slice.lastIndexOf(" ");
  return `${(cut > 80 ? slice.slice(0, cut) : slice).trim()}…`;
}
