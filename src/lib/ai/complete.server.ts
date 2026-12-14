import { getRequest } from "@tanstack/react-start/server";

export type ProviderId = "grok" | "openai" | "nvidia";

export type ChatResult = { ok: true; text: string } | { ok: false; error: string };

const hits = new Map<string, number[]>();

function clientBucket(): string {
  try {
    const request = getRequest();
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    return forwarded || "local";
  } catch {
    return "local";
  }
}

function allow(bucket: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const recent = (hits.get(bucket) ?? []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    hits.set(bucket, recent);
    return false;
  }
  recent.push(now);
  hits.set(bucket, recent);
  return true;
}

function scrub(body: string, secret: string): string {
  let text = secret ? body.split(secret).join("…") : body;
  text = text.replace(/sk-[A-Za-z0-9_-]+/g, "sk-…").replace(/nvapi-[A-Za-z0-9_-]+/g, "nvapi-…");
  return text.replace(/\s+/g, " ").trim().slice(0, 220);
}

function errorMessage(status: number, body: string, secret: string): string {
  let detail = "";
  try {
    const parsed = JSON.parse(body) as { error?: { message?: string }; message?: string; detail?: string };
    detail = parsed.error?.message || parsed.message || parsed.detail || "";
  } catch {
    detail = body;
  }
  detail = scrub(detail, secret);
  if (status === 401 || status === 403) {
    return detail
      ? `The provider refused that key (${status}). ${detail}`
      : `The provider refused that key (${status}). Check it in Settings.`;
  }
  if (status === 429) return "The provider is rate-limiting this desk. Wait a moment and try again.";
  return detail ? `The model didn’t answer (${status}). ${detail}` : `The model didn’t answer (${status}).`;
}

function endpoint(provider: ProviderId): { url: string; model: string } {
  if (provider === "openai") {
    return { url: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini" };
  }
  if (provider === "nvidia") {
    return {
      url: "https://integrate.api.nvidia.com/v1/chat/completions",
      model: "meta/llama-3.3-70b-instruct",
    };
  }
  return { url: "https://api.x.ai/v1/chat/completions", model: "grok-4.5" };
}

export function grokReady(): boolean {
  return Boolean(process.env.XAI_API_KEY);
}

export async function runChat(args: {
  provider: ProviderId;
  apiKey: string;
  system: string;
  user: string;
  maxTokens: number;
}): Promise<ChatResult> {
  const bucket = clientBucket();
  if (!allow(`ai:${bucket}`, 20, 10 * 60 * 1000)) {
    return {
      ok: false,
      error: "This desk is pausing AI calls for a few minutes so it doesn’t burn through credits. Headlines still work.",
    };
  }

  let apiKey = args.apiKey.trim();
  if (args.provider === "grok") {
    apiKey = process.env.XAI_API_KEY ?? "";
    if (!apiKey) {
      return {
        ok: false,
        error: "Built-in Grok isn’t available here. Add your own OpenAI or NVIDIA key in Settings.",
      };
    }
  } else if (!apiKey) {
    return {
      ok: false,
      error:
        args.provider === "openai"
          ? "Add your OpenAI API key in Settings first."
          : "Add your NVIDIA API key in Settings first.",
    };
  }

  const { url, model } = endpoint(args.provider);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      signal: AbortSignal.timeout(28000),
      body: JSON.stringify({
        model,
        temperature: 0.3,
        max_tokens: args.maxTokens,
        stream: false,
        messages: [
          { role: "system", content: args.system },
          { role: "user", content: args.user },
        ],
      }),
    });
    const body = await response.text();
    if (!response.ok) {
      if (args.provider === "grok" && (response.status === 401 || response.status === 403)) {
        return {
          ok: false,
          error: "Built-in Grok refused the connected key. Switch to your own OpenAI or NVIDIA key in Settings.",
        };
      }
      return { ok: false, error: errorMessage(response.status, body, apiKey) };
    }
    const parsed = JSON.parse(body) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = parsed.choices?.[0]?.message?.content?.trim() ?? "";
    if (!text) return { ok: false, error: "The model returned an empty answer." };
    return { ok: true, text };
  } catch (error) {
    const message = error instanceof Error ? error.message : "The model request failed.";
    if (/timeout|aborted/i.test(message)) {
      return { ok: false, error: "The model took too long. Try again." };
    }
    return { ok: false, error: "The model request failed before an answer came back." };
  }
}
