import { useLoaderData } from "@tanstack/react-router";
import { useMemo } from "react";
import { mergeArticles } from "./news/text";
import { providerLabel, useExtras, useHydrated, useSettings, type AiProvider } from "./settings";

export function useDesk() {
  return useLoaderData({ from: "__root__" });
}

export function useMergedArticles() {
  const { briefing } = useDesk();
  const extras = useExtras((state) => state.articles);
  return useMemo(
    () => mergeArticles([briefing.articles, extras]),
    [briefing.articles, extras],
  );
}

export function useAiReady(): {
  ready: boolean;
  pending: boolean;
  provider: AiProvider;
  apiKey: string;
  reason: string;
  label: string;
} {
  const { ai } = useDesk();
  const hydrated = useHydrated();
  const provider = useSettings((state) => state.provider);
  const openaiKey = useSettings((state) => state.openaiKey);
  const nvidiaKey = useSettings((state) => state.nvidiaKey);
  const label = providerLabel(provider);

  if (!hydrated) {
    return { ready: false, pending: true, provider, apiKey: "", reason: "", label };
  }
  if (provider === "grok") {
    if (!ai.grok) {
      return {
        ready: false,
        pending: false,
        provider,
        apiKey: "",
        label,
        reason: "Built-in Grok isn’t available. Add an OpenAI or NVIDIA key in Settings.",
      };
    }
    return { ready: true, pending: false, provider, apiKey: "", reason: "", label };
  }
  if (provider === "openai") {
    if (!openaiKey.trim()) {
      return {
        ready: false,
        pending: false,
        provider,
        apiKey: "",
        label,
        reason: "Add your OpenAI key in Settings to turn explanations on.",
      };
    }
    return { ready: true, pending: false, provider, apiKey: openaiKey.trim(), reason: "", label };
  }
  if (!nvidiaKey.trim()) {
    return {
      ready: false,
      pending: false,
      provider,
      apiKey: "",
      label,
      reason: "Add your NVIDIA key in Settings to turn explanations on.",
    };
  }
  return { ready: true, pending: false, provider, apiKey: nvidiaKey.trim(), reason: "", label };
}
