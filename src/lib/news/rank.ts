import type { Article } from "./types";

const STOP = new Set([
  "the",
  "and",
  "for",
  "with",
  "what",
  "why",
  "how",
  "who",
  "between",
  "right",
  "now",
  "explain",
  "situation",
  "simply",
  "happening",
  "about",
  "from",
  "that",
  "this",
  "have",
  "has",
  "are",
  "was",
  "were",
  "you",
  "your",
  "into",
  "over",
  "after",
  "before",
  "their",
  "they",
  "them",
  "just",
  "like",
  "does",
  "did",
  "can",
  "could",
  "should",
  "would",
  "please",
  "tell",
  "latest",
  "today",
  "current",
  "currently",
]);

export function termsOf(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length > 2 && !STOP.has(term));
}

export function scoreArticle(article: Article, query: string): number {
  const terms = termsOf(query);
  if (terms.length === 0) return 0;
  const hay = `${article.title} ${article.summary} ${article.region} ${article.topics.join(" ")} ${article.source}`.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (!hay.includes(term)) continue;
    score += term.length > 5 ? 3 : 1;
    if (article.title.toLowerCase().includes(term)) score += 2;
  }
  return score;
}

export function rankArticles(articles: Article[], query: string, limit = 6): Article[] {
  const ranked = articles
    .map((article) => ({ article, score: scoreArticle(article, query) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || Date.parse(b.article.publishedAt) - Date.parse(a.article.publishedAt));
  if (ranked.length > 0) return ranked.slice(0, limit).map((row) => row.article);
  return articles.slice(0, Math.min(4, limit));
}
