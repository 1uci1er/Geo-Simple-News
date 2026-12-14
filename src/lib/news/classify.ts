import type { Region, Topic } from "./types";

const REGION_PATTERNS: { region: Region; re: RegExp }[] = [
  {
    region: "Middle East",
    re: /\b(gaza|israel(?:i)?|iran(?:ian)?|iraq(?:i)?|syria(?:n)?|yemen(?:i)?|leban(?:on|ese)|saudi|qatar(?:i)?|emirates|uae|dubai|t(?:u|ü)rkiye|turkey|turkish|ankara|hezbollah|houthi|netanyahu|tehran|jerusalem|west bank|jordan(?:ian)?|oman(?:i)?|bahrain|kuwait|hamas|golan|baghdad|damascus|cairo|egypt(?:ian)?|palestine|palestinian|red sea|gulf states?)\b/i,
  },
  {
    region: "Europe",
    re: /\b(ukrain\w*|russia(?:n)?|moscow|kyiv|kiev|crimea|nato|german(?:y)?|france|french|britain|british|england|scotland|uk\b|london|paris|berlin|poland|polish|hungary|hungar\w*|moldova|putin|zelensky\w*|brussels|ital(?:y|ian)|spain|spanish|sweden|finland|norway|netherlands|dutch|greece|greek|balkan\w*|serbia(?:n)?|europe(?:an)?|\beu\b|starmer|macron|scholz|albania(?:n)?|kosovo|georgia)\b/i,
  },
  {
    region: "Asia-Pacific",
    re: /\b(china|chinese|taiwan(?:ese)?|beijing|taipei|japan(?:ese)?|korea(?:n)?|pyongyang|seoul|tokyo|india(?:n)?|pakistan(?:i)?|australia(?:n)?|asean|philippines|vietnam(?:ese)?|indonesia(?:n)?|myanmar|burma|south china sea|xi jinping|modi|pacific|singapore|thailand|thai|bangladesh|sri lanka|afghanistan|afghan|nepal|new zealand|kim jong|hong kong|xinjiang)\b/i,
  },
  {
    region: "Americas",
    re: /\b(united states|u\.s\.|usa|american|washington|white house|congress|senate|pentagon|biden|trump|canada|canadian|ottawa|mexico|mexican|brazil(?:ian)?|venezuela(?:n)?|colombia(?:n)?|argentina|cuba(?:n)?|peru(?:vian)?|chile(?:an)?|latin america|caribbean|maduro|whitehouse|haiti(?:an)?)\b/i,
  },
  {
    region: "Africa",
    re: /\b(africa(?:n)?|nigeria(?:n)?|kenya(?:n)?|ethiopia(?:n)?|sudan(?:ese)?|somalia|somali|south africa|sahel|ghana(?:ian)?|rwanda(?:n)?|niger\b|mali(?:an)?|chad(?:ian)?|congo(?:lese)?|uganda(?:n)?|tanzania|cameroon|senegal|morocco|moroccan|algeria(?:n)?|libya(?:n)?|tunisia(?:n)?|burkina|african union)\b/i,
  },
];

const TOPIC_PATTERNS: { topic: Topic; re: RegExp }[] = [
  {
    topic: "Wars",
    re: /\b(war|wars|airstrike|air strike|missile|troops|invasion|ceasefire|military|conflict|bombing|front\s?line|artillery|drone strike|occupation|insurgent|militant|artillery|hostage|shelling)\b/i,
  },
  {
    topic: "Elections",
    re: /\b(election|elections|ballot|polling|referendum|runoff|inauguration|voters?|campaign|snap election)\b/i,
  },
  {
    topic: "Diplomacy",
    re: /\b(diplomat\w*|diplomacy|summit|treaty|ambassador|sanction\w*|united nations|\bun\b|envoy|accord|embassy|foreign minister|negotiat\w*|security council|talks)\b/i,
  },
  {
    topic: "Economy",
    re: /\b(econom\w*|trade deal|tariffs?|oil|inflation|gdp|imf|opec|exports?|imports?|currency|recession|supply chain|debt|markets?)\b/i,
  },
  {
    topic: "Technology",
    re: /\b(cyber\w*|semiconductor|chip exports?|artificial intelligence|\bai\b|satellite|hack(?:ers|ing|ed)?|spyware|quantum|technology|tech war)\b/i,
  },
];

const CULTURE =
  /\b(guitar|fender|film|movie|album|oscar|box office|celebrity|tv show|premier league|football|soccer|recipe|horoscope)\b/i;

const SKIP =
  /\b(football(?:er)?s?|soccer|premier league|champions league|\bnba\b|\bnfl\b|grand slam|box office|oscars?|grammys?|horoscope|recipe|celebrity|kardashian|cricket|tennis star)\b/i;

const WEATHER =
  /\b(storms?|flood(?:ing|s)?|hurricane|typhoon|wildfire|heatwave|tornado|blizzard|weather)\b/i;

const POLITICAL =
  /\b(government|president|prime minister|minister|protest\w*|election|war|military|army|sanction\w*|diplomat\w*|border|parliament|coup|treaty|nuclear|refugee\w*|summit|troops|vote|opposition|regime|missile|ceasefire|invasion|nato|united nations|security council|talks|embassy|intelligence|tariff\w*|conflict|rebel\w*|militant|airstrike|drone|coalition|ballot|chancellor|blockade|embargo|sovereign\w*|territor\w*|strait|crisis|standoff|alliance|officials|killed in|attack)\b/i;

export function classifyTopics(text: string): Topic[] {
  const topics: Topic[] = [];
  for (const { topic, re } of TOPIC_PATTERNS) {
    if (re.test(text)) topics.push(topic);
  }
  const hardWar =
    /\b(airstrike|missile|troops|invasion|ceasefire|military|soldier|artillery|militant|shelling|front\s?line|civil war|war in|at war)\b/i;
  if (topics.includes("Wars") && CULTURE.test(text) && !hardWar.test(text)) {
    return topics.filter((topic) => topic !== "Wars").slice(0, 3);
  }
  return topics.slice(0, 3);
}

export function classifyRegion(text: string, hint: Region | null): Region {
  let best: Region | null = null;
  let bestScore = 0;
  for (const { region, re } of REGION_PATTERNS) {
    const matches = text.match(new RegExp(re.source, "gi"));
    const score = matches?.length ?? 0;
    if (score > bestScore || (score === bestScore && score > 0 && region === hint)) {
      best = region;
      bestScore = score;
    }
  }
  if (!best) return hint ?? "Global";
  return best;
}

export function shouldKeep(
  text: string,
  hint: Region | null,
  topics: Topic[],
  scoped: boolean,
): boolean {
  if (SKIP.test(text)) return false;
  const weatherOnly = WEATHER.test(text) && !POLITICAL.test(text) && topics.length === 0;
  if (weatherOnly) return false;
  if (CULTURE.test(text) && topics.length === 0 && !POLITICAL.test(text)) return false;
  if (topics.length > 0 || POLITICAL.test(text)) return true;
  return Boolean(scoped && hint && /\b(government|president|minister|election|border|protest)\b/i.test(text));
}
