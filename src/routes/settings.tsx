import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ReadSizeControl } from "@/components/stories";
import { Button } from "@/components/ui/button";
import { checkProvider } from "@/lib/desk.functions";
import {
  applyTheme,
  providerLabel,
  useHydrated,
  useSettings,
  type AiProvider,
  type ThemeMode,
} from "@/lib/settings";
import { useDesk } from "@/lib/use-desk";
import { cn } from "@/lib/cn";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings · GeoSimple" }] }),
  component: SettingsPage,
});

const PROVIDERS: { id: AiProvider; title: string; detail: string }[] = [
  { id: "grok", title: "Built-in Grok", detail: "Uses the key already connected to this app. You don’t paste anything." },
  { id: "openai", title: "OpenAI", detail: "Your key. The desk calls gpt-4o-mini, a smaller, cheaper model." },
  { id: "nvidia", title: "NVIDIA", detail: "Your key. The desk calls meta/llama-3.3-70b-instruct on build.nvidia.com." },
];

function SettingsPage() {
  const { ai } = useDesk();
  const hydrated = useHydrated();
  const settings = useSettings();
  const [show, setShow] = useState<Record<string, boolean>>({});
  const [check, setCheck] = useState<{ status: "idle" | "loading" | "ok" | "error"; message: string }>({
    status: "idle",
    message: "",
  });

  const provider = settings.provider;
  const keyFor =
    provider === "openai" ? settings.openaiKey : provider === "nvidia" ? settings.nvidiaKey : "";

  async function testKey() {
    setCheck({ status: "loading", message: "" });
    try {
      const result = await checkProvider({ data: { provider, apiKey: keyFor } });
      if (!result.ok) setCheck({ status: "error", message: result.error });
      else setCheck({ status: "ok", message: result.message });
    } catch {
      setCheck({ status: "error", message: "The check didn’t finish." });
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">Settings</p>
        <h1 className="mt-2 font-serif text-4xl leading-headline text-ink md:text-5xl">Your keys, your calls</h1>
        <p className="mt-3 max-w-prose text-lg leading-relaxed text-muted">
          Headlines load without a key. Explanations and smart search run only when you press the button,
          using the provider you pick here.
        </p>

        <section className="mt-8 border border-line bg-surface p-4 md:p-5">
          <h2 className="font-serif text-2xl text-ink">Appearance</h2>
          <div className="mt-4">
            <p className="text-sm font-semibold text-ink">Text size</p>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-muted">
              Larger type for summaries and explanations. Navigation stays the same size.
            </p>
            <div className="mt-2">
              <ReadSizeControl />
            </div>
          </div>
          <p className="mt-4 text-sm font-semibold text-ink">Color</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(["light", "dark", "system"] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={settings.theme === mode}
                className={cn(
                  "inline-flex min-h-11 items-center border px-3 text-sm capitalize",
                  settings.theme === mode
                    ? "border-ink bg-ink text-paper"
                    : "border-line bg-paper text-ink",
                )}
                onClick={() => {
                  settings.set({ theme: mode });
                  applyTheme(mode);
                }}
              >
                {mode}
              </button>
            ))}
          </div>
        </section>

        <section className="mt-4 border border-line bg-surface p-4 md:p-5">
          <h2 className="font-serif text-2xl text-ink">AI provider</h2>
          <div className="mt-3 grid gap-2">
            {PROVIDERS.map((item) => {
              const disabled = item.id === "grok" && hydrated && !ai.grok;
              const on = provider === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={on}
                  className={cn(
                    "border px-3 py-3 text-left",
                    on ? "border-ink bg-chip" : "border-line bg-paper",
                    disabled && "opacity-50",
                  )}
                  onClick={() => settings.set({ provider: item.id })}
                >
                  <span className="block text-sm font-semibold text-ink">{item.title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-muted">
                    {item.detail}
                    {item.id === "grok" && hydrated
                      ? ai.grok
                        ? " Available on this desk."
                        : " Not available in this environment."
                      : ""}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button onClick={testKey} disabled={check.status === "loading" || (provider !== "grok" && !keyFor.trim())}>
              {check.status === "loading" ? "Checking…" : `Check ${providerLabel(provider)}`}
            </Button>
            {check.status === "ok" ? <p className="text-sm text-ink">{check.message}</p> : null}
            {check.status === "error" ? <p className="text-sm text-accent">{check.message}</p> : null}
          </div>
        </section>

        <KeyField
          label="OpenAI API key"
          value={settings.openaiKey}
          shown={Boolean(show.openai)}
          onToggle={() => setShow((state) => ({ ...state, openai: !state.openai }))}
          onChange={(value) => settings.set({ openaiKey: value })}
          placeholder="sk-…"
        />
        <KeyField
          label="NVIDIA API key"
          value={settings.nvidiaKey}
          shown={Boolean(show.nvidia)}
          onToggle={() => setShow((state) => ({ ...state, nvidia: !state.nvidia }))}
          onChange={(value) => settings.set({ nvidiaKey: value })}
          placeholder="nvapi-…"
        />
        <KeyField
          label="NewsAPI key (optional)"
          value={settings.newsApiKey}
          shown={Boolean(show.news)}
          onToggle={() => setShow((state) => ({ ...state, news: !state.news }))}
          onChange={(value) => settings.set({ newsApiKey: value })}
          placeholder="NewsAPI key"
        />
        <KeyField
          label="GNews key (optional)"
          value={settings.gnewsKey}
          shown={Boolean(show.gnews)}
          onToggle={() => setShow((state) => ({ ...state, gnews: !state.gnews }))}
          onChange={(value) => settings.set({ gnewsKey: value })}
          placeholder="GNews key"
        />
        <Button
          variant="line"
          className="mt-4"
          onClick={() =>
            settings.set({ openaiKey: "", nvidiaKey: "", newsApiKey: "", gnewsKey: "" })
          }
        >
          Clear saved keys
        </Button>
      </div>

      <aside className="lg:col-span-5">
        <div className="border border-line bg-surface p-4 md:p-5">
          <h2 className="font-serif text-2xl text-ink">How to get a key</h2>
          <dl className="mt-4 space-y-5 text-sm leading-relaxed text-muted">
            <div>
              <dt className="font-semibold text-ink">OpenAI</dt>
              <dd className="mt-1">
                Create a key at{" "}
                <a className="text-accent underline underline-offset-2" href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">
                  platform.openai.com/api-keys
                </a>
                . It’s a paid account. GeoSimple uses gpt-4o-mini so each explanation stays small. You pay
                OpenAI, not this desk.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">NVIDIA</dt>
              <dd className="mt-1">
                Sign in at{" "}
                <a className="text-accent underline underline-offset-2" href="https://build.nvidia.com/" target="_blank" rel="noreferrer">
                  build.nvidia.com
                </a>
                , open a model, and choose Get API Key. Many models include free credits. Paste the key
                that starts with nvapi-.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">NewsAPI and GNews</dt>
              <dd className="mt-1">
                Optional. The desk already reads BBC, Al Jazeera, France 24, Deutsche Welle, and Google
                News. Add{" "}
                <a className="text-accent underline underline-offset-2" href="https://newsapi.org/" target="_blank" rel="noreferrer">
                  NewsAPI
                </a>{" "}
                or{" "}
                <a className="text-accent underline underline-offset-2" href="https://gnews.io/" target="_blank" rel="noreferrer">
                  GNews
                </a>{" "}
                if you want extra headlines. Free NewsAPI keys are sometimes blocked from hosted servers —
                if that happens, the public wires still load.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Where keys live</dt>
              <dd className="mt-1">
                They stay in this browser’s local storage. They are sent only when you explain a story,
                ask a question, check a key, or (for news keys) refresh headlines. They are not written
                into a database.
              </dd>
            </div>
          </dl>
        </div>
      </aside>
    </div>
  );
}

function KeyField({
  label,
  value,
  shown,
  onToggle,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  shown: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const id = label.toLowerCase().replace(/[^a-z]+/g, "-");
  return (
    <section className="mt-4 border border-line bg-surface p-4 md:p-5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-serif text-2xl text-ink">
          {label}
        </label>
        <button type="button" className="min-h-11 px-2 text-sm text-muted hover:text-ink" onClick={onToggle}>
          {shown ? "Hide" : "Show"}
        </button>
      </div>
      <input
        id={id}
        value={value}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        type={shown ? "text" : "password"}
        onChange={(event) => onChange(event.target.value)}
        onBlur={(event) => onChange(event.target.value.trim())}
        className="mt-3 min-h-12 w-full border border-line bg-paper px-3 text-base text-ink outline-none placeholder:text-muted"
      />
      <p className="mt-2 text-sm text-muted">
        {value.trim() ? `Saved in this browser · ends in ${value.trim().slice(-4)}` : "Nothing saved yet."}
      </p>
    </section>
  );
}
