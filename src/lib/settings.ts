import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Article } from "./news/types";

export type AiProvider = "grok" | "openai" | "nvidia";
export type ThemeMode = "light" | "dark" | "system";
export type ReadSize = "s" | "m" | "l";

type SettingsState = {
  provider: AiProvider;
  openaiKey: string;
  nvidiaKey: string;
  newsApiKey: string;
  gnewsKey: string;
  theme: ThemeMode;
  readSize: ReadSize;
  set: (
    partial: Partial<
      Pick<
        SettingsState,
        "provider" | "openaiKey" | "nvidiaKey" | "newsApiKey" | "gnewsKey" | "theme" | "readSize"
      >
    >,
  ) => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      provider: "grok",
      openaiKey: "",
      nvidiaKey: "",
      newsApiKey: "",
      gnewsKey: "",
      theme: "system",
      readSize: "m",
      set: (partial) => set(partial),
    }),
    { name: "geosimple-settings" },
  ),
);

type ExtraState = {
  articles: Article[];
  note: string;
  setArticles: (articles: Article[]) => void;
  setNote: (note: string) => void;
};

export const useExtras = create<ExtraState>((set) => ({
  articles: [],
  note: "",
  setArticles: (articles) => set({ articles }),
  setNote: (note) => set({ note }),
}));

export const useSaved = create<{
  items: Article[];
  toggle: (article: Article) => void;
}>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (article) => {
        const items = get().items;
        const next = items.some((item) => item.id === article.id)
          ? items.filter((item) => item.id !== article.id)
          : [article, ...items].slice(0, 40);
        set({ items: next });
      },
    }),
    { name: "geosimple-saved" },
  ),
);
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const finish = () => setHydrated(true);
    if (useSettings.persist.hasHydrated()) finish();
    const unsub = useSettings.persist.onFinishHydration(finish);
    return () => {
      unsub();
    };
  }, []);
  return hydrated;
}

export function applyTheme(theme: ThemeMode) {
  const dark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
  localStorage.setItem("geosimple-theme", theme);
}

export function providerLabel(provider: AiProvider): string {
  if (provider === "openai") return "OpenAI";
  if (provider === "nvidia") return "NVIDIA";
  return "Grok";
}
