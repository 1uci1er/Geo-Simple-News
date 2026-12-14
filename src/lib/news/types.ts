export const REGIONS = [
  "Middle East",
  "Europe",
  "Asia-Pacific",
  "Americas",
  "Africa",
  "Global",
] as const;

export type Region = (typeof REGIONS)[number];

export const TOPICS = ["Wars", "Elections", "Diplomacy", "Economy", "Technology"] as const;

export type Topic = (typeof TOPICS)[number];

export type Article = {
  id: string;
  title: string;
  summary: string;
  source: string;
  url: string;
  publishedAt: string;
  region: Region;
  topics: Topic[];
  image: string | null;
};

export type FeedHealth = {
  id: string;
  source: string;
  ok: boolean;
  count: number;
  error?: string;
};

export type Briefing = {
  articles: Article[];
  fetchedAt: string;
  sources: FeedHealth[];
};

export type Feed = {
  id: string;
  source: string;
  url: string;
  hint: Region | null;
  scoped: boolean;
};

export const REGION_NOTE: Record<Region, string> = {
  "Middle East": "Wars, talks, and energy politics from the Gulf to the Levant.",
  Europe: "The war in Ukraine, European governments, NATO, and the unions next door.",
  "Asia-Pacific": "China, Taiwan, the Koreas, India, and the Pacific alliances around them.",
  Americas: "Washington, Latin America, and the politics that move this hemisphere.",
  Africa: "Elections, conflicts, and deals from the Sahel to the Cape.",
  Global: "Stories that don’t sit neatly in one region — markets, climate, and institutions.",
};

export const TOPIC_NOTE: Record<Topic, string> = {
  Wars: "Fighting, ceasefires, strikes, and the people caught in them.",
  Elections: "Votes, campaigns, and who is trying to take or keep power.",
  Diplomacy: "Talks, treaties, sanctions, envoys, and the deals behind them.",
  Economy: "Trade, oil, debt, tariffs, and how money is used as pressure.",
  Technology: "Chips, cyber attacks, and tools states use on each other.",
};
