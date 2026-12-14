import { classifyRegion, classifyTopics, shouldKeep } from "./classify";
import { articleId, cleanText, clip } from "./text";
import type { Article, Feed } from "./types";

function tagText(block: string, name: string): string {
  const match = block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return match?.[1] ? cleanText(match[1]) : "";
}

function imageFrom(block: string): string | null {
  const patterns = [
    /<media:thumbnail\b[^>]*\burl="([^"]+)"/i,
    /<media:content\b[^>]*\burl="([^"]+)"/i,
    /<enclosure\b[^>]*\burl="([^"]+)"/i,
  ];
  for (const pattern of patterns) {
    const match = block.match(pattern);
    if (match?.[1]) return safeHttp(cleanText(match[1]));
  }
  return null;
}

function safeHttp(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function upgradeImage(url: string | null): string | null {
  if (!url) return null;
  return url
    .replace("/ace/standard/240/", "/ace/standard/976/")
    .replace("/ace/standard/320/", "/ace/standard/976/");
}

function publishedFrom(block: string): string {
  const raw = tagText(block, "pubDate") || tagText(block, "dc:date") || tagText(block, "published");
  const time = Date.parse(raw);
  if (!raw || Number.isNaN(time)) return "";
  return new Date(time).toISOString();
}

function splitGoogle(title: string, source: string): { title: string; source: string } {
  const parts = title.split(" - ");
  if (parts.length < 2) return { title, source };
  const maybe = parts[parts.length - 1]?.trim() ?? "";
  if (maybe.length < 2 || maybe.length > 48) return { title, source };
  const nextTitle = parts.slice(0, -1).join(" - ").trim();
  if (nextTitle.length < 8) return { title, source };
  return { title: nextTitle, source: maybe };
}

export function parseFeed(xml: string, feed: Feed): Article[] {
  const blocks = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
  const articles: Article[] = [];
  for (const block of blocks.slice(0, 16)) {
    let title = tagText(block, "title");
    let source = feed.source;
    if (feed.id === "gn") {
      const split = splitGoogle(title, source);
      title = split.title;
      source = split.source;
    }
    const linkRaw = tagText(block, "link");
    const url = safeHttp(linkRaw);
    if (!title || !url) continue;
    let summary = tagText(block, "description") || tagText(block, "summary");
    if (summary.length < 40 || summary.toLowerCase() === title.toLowerCase()) summary = "";
    if (/^https?:\/\//i.test(summary)) summary = "";
    summary = clip(summary, 420);
    const blob = `${title} ${summary}`;
    const topics = classifyTopics(blob);
    if (!shouldKeep(blob, feed.hint, topics, feed.scoped)) continue;
    articles.push({
      id: articleId(url),
      title: clip(title, 220).replace(/…$/, title.length > 220 ? "…" : ""),
      summary,
      source,
      url,
      publishedAt: publishedFrom(block),
      region: classifyRegion(blob, feed.hint),
      topics,
      image: upgradeImage(imageFrom(block)),
    });
  }
  return articles;
}
