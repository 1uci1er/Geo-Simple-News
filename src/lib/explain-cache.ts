type ExplainEntry = {
  explanation: string;
  whyCare: string;
  at: number;
};

type AskEntry = {
  answer: string;
  whyCare: string;
  unsure: string;
  at: number;
};

const EXPLAIN_KEY = "geosimple-explain-v1";
const ASK_KEY = "geosimple-ask-v1";
const MAX = 40;
const MAX_AGE = 1000 * 60 * 60 * 24 * 3;

function readMap<T>(key: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object") return parsed as Record<string, T>;
  } catch {
    /* ignore broken cache */
  }
  return {};
}

function writeMap<T extends { at: number }>(key: string, map: Record<string, T>) {
  const entries = Object.entries(map)
    .filter(([, value]) => Date.now() - value.at < MAX_AGE)
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, MAX);
  localStorage.setItem(key, JSON.stringify(Object.fromEntries(entries)));
}

export function readExplain(id: string, provider: string): ExplainEntry | null {
  const hit = readMap<ExplainEntry>(EXPLAIN_KEY)[`${provider}:${id}`];
  if (!hit?.explanation) return null;
  if (Date.now() - hit.at > MAX_AGE) return null;
  return hit;
}

export function writeExplain(id: string, provider: string, entry: Omit<ExplainEntry, "at">) {
  const map = readMap<ExplainEntry>(EXPLAIN_KEY);
  map[`${provider}:${id}`] = { ...entry, at: Date.now() };
  writeMap(EXPLAIN_KEY, map);
}

export function readAsk(question: string, provider: string): AskEntry | null {
  const hit = readMap<AskEntry>(ASK_KEY)[`${provider}:${question.trim().toLowerCase()}`];
  if (!hit?.answer) return null;
  if (Date.now() - hit.at > MAX_AGE) return null;
  return hit;
}

export function writeAsk(question: string, provider: string, entry: Omit<AskEntry, "at">) {
  const map = readMap<AskEntry>(ASK_KEY);
  map[`${provider}:${question.trim().toLowerCase()}`] = { ...entry, at: Date.now() };
  writeMap(ASK_KEY, map);
}
