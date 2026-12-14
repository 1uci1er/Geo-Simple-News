import { createServerFn } from "@tanstack/react-start";
import type { Article } from "./news/types";

type ProviderId = "grok" | "openai" | "nvidia";

const EXPLAIN_SYSTEM = `You are the GeoSimple desk editor. You explain geopolitics to a smart 15-year-old.
Rules:
- Plain English. Short sentences. No jargon. If a term is unavoidable, define it in the same sentence.
- Do not invent numbers, quotes, dates, or casualty counts. If the clip does not say, do not guess.
- Name the main players in ordinary words (countries, leaders, groups).
- Return only JSON with keys "explanation" and "whyCare".
- explanation: 3 to 5 sentences on what happened, why it matters, and who is involved.
- whyCare: 1 or 2 sentences on why an ordinary person should care. No lecture.`;

const ASK_SYSTEM = `You are the GeoSimple desk editor. Answer in plain English for a smart 15-year-old.
Rules:
- Use the wire clips as your freshest evidence. Do not invent numbers, quotes, or casualty counts.
- If the clips do not cover the question, say what you are unsure about instead of pretending.
- No jargon. Define any hard word in the same sentence.
- Return only JSON with keys "answer", "whyCare", and "unsure".
- answer: 4 to 7 short sentences.
- whyCare: 1 or 2 sentences.
- unsure: one sentence on what these clips do not confirm, or an empty string.`;

function asProvider(value: unknown): ProviderId | null {
  return value === "grok" || value === "openai" || value === "nvidia" ? value : null;
}

function clipText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function parseJsonBlock(text: string): Record<string, unknown> | null {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned) as unknown;
    if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        const parsed = JSON.parse(cleaned.slice(start, end + 1)) as unknown;
        if (parsed && typeof parsed === "object") return parsed as Record<string, unknown>;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export const getBriefing = createServerFn({ method: "GET" }).handler(async () => {
  const { loadBriefing } = await import("./news/aggregate.server");
  return loadBriefing(false);
});

export const refreshBriefing = createServerFn({ method: "POST" }).handler(async () => {
  const { loadBriefing } = await import("./news/aggregate.server");
  return loadBriefing(true);
});

export const getAiStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { grokReady } = await import("./ai/complete.server");
  return { grok: grokReady() };
});

export const fetchKeyedNews = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }) => {
    const body = (data ?? {}) as { newsApiKey?: unknown; gnewsKey?: unknown };
    const { loadKeyedNews } = await import("./news/aggregate.server");
    return loadKeyedNews(clipText(body.newsApiKey, 200), clipText(body.gnewsKey, 200));
  });

export const explainArticle = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }) => {
    const body = (data ?? {}) as { provider?: unknown; apiKey?: unknown; article?: Partial<Article> };
    const provider = asProvider(body.provider);
    const article = body.article;
    if (!provider || !article || typeof article.title !== "string") {
      return { ok: false as const, error: "Choose a provider and a story first." };
    }
    const { runChat } = await import("./ai/complete.server");
    const result = await runChat({
      provider,
      apiKey: clipText(body.apiKey, 300),
      maxTokens: 420,
      system: EXPLAIN_SYSTEM,
      user: `Explain this dispatch. Return JSON only.
Title: ${clipText(article.title, 300)}
Source: ${clipText(article.source, 80)}
Published: ${clipText(article.publishedAt, 40)}
Region: ${clipText(article.region, 40)}
Summary: ${clipText(article.summary, 900) || "(no summary on the wire)"}`,
    });
    if (!result.ok) return result;
    const json = parseJsonBlock(result.text);
    const explanation = typeof json?.explanation === "string" ? json.explanation.trim() : "";
    const whyCare = typeof json?.whyCare === "string" ? json.whyCare.trim() : "";
    if (!explanation) {
      return { ok: true as const, explanation: result.text.trim(), whyCare: "" };
    }
    return { ok: true as const, explanation, whyCare };
  });

export const askDesk = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }) => {
    const body = (data ?? {}) as {
      provider?: unknown;
      apiKey?: unknown;
      question?: unknown;
      clips?: { title?: string; source?: string; publishedAt?: string; summary?: string; region?: string }[];
    };
    const provider = asProvider(body.provider);
    const question = clipText(body.question, 400);
    if (!provider || question.length < 2) {
      return { ok: false as const, error: "Ask a real question, and pick a provider in Settings." };
    }
    const clips = Array.isArray(body.clips) ? body.clips.slice(0, 6) : [];
    const clipBlock =
      clips.length === 0
        ? "(no matching wire clips)"
        : clips
            .map((clip, index) => {
              return `${index + 1}. ${clipText(clip.title, 200)} (${clipText(clip.source, 60)}, ${clipText(clip.region, 40)}, ${clipText(clip.publishedAt, 40)})
${clipText(clip.summary, 320) || "(no summary)"}`;
            })
            .join("\n");
    const { runChat } = await import("./ai/complete.server");
    const result = await runChat({
      provider,
      apiKey: clipText(body.apiKey, 300),
      maxTokens: 640,
      system: ASK_SYSTEM,
      user: `Question: ${question}

Wire clips:
${clipBlock}

Return JSON only.`,
    });
    if (!result.ok) return result;
    const json = parseJsonBlock(result.text);
    const answer = typeof json?.answer === "string" ? json.answer.trim() : "";
    const whyCare = typeof json?.whyCare === "string" ? json.whyCare.trim() : "";
    const unsure = typeof json?.unsure === "string" ? json.unsure.trim() : "";
    if (!answer) return { ok: true as const, answer: result.text.trim(), whyCare: "", unsure: "" };
    return { ok: true as const, answer, whyCare, unsure };
  });

export const checkProvider = createServerFn({ method: "POST" })
  .validator((input: unknown) => input)
  .handler(async ({ data }) => {
    const body = (data ?? {}) as { provider?: unknown; apiKey?: unknown };
    const provider = asProvider(body.provider);
    if (!provider) return { ok: false as const, error: "Pick a provider." };
    const { runChat } = await import("./ai/complete.server");
    const result = await runChat({
      provider,
      apiKey: clipText(body.apiKey, 300),
      maxTokens: 16,
      system: "Reply with the single word READY.",
      user: "Reply with the single word READY.",
    });
    if (!result.ok) return result;
    return { ok: true as const, message: "This provider answered. The key works." };
  });
