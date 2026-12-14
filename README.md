# GeoSimple — World Affairs, Plain English

A modern, full-stack news aggregator and briefing desk built with **TanStack Start**, **React**, **Tailwind CSS**, and **on-demand AI explanations**. Designed with an editorial newspaper aesthetic, comfortable reading controls, and local-first privacy.

---

## Key Features

- **Editorial Reading Experience:** High-contrast typography (`Newsreader` & `Source Sans 3`), adjustable reading sizes (`A−`, `A`, `A+`), estimated reading times, and light/dark themes.
- **On-Demand AI Explanations:** Plain-English ("Explain like I’m 15") breakdowns and *"Why should I care?"* context powered by Grok, OpenAI, or NVIDIA—generated only when you ask.
- **Multi-Angle Exploration:** Filter live dispatches by **Region**, **Topic**, **Source**, **Keyword Search**, or save articles to your local reading list.
- **Privacy-First Keys:** Optional API keys (`NewsAPI`, `GNews`, `OpenAI`, `NVIDIA`) stay strictly inside your browser's local storage.
- **PWA & Mobile Ready:** Installable on desktop and mobile with responsive navigation and offline-friendly caching.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework** | TanStack Start, TanStack Router, React, TypeScript |
| **Styling** | Tailwind CSS, Radix UI, Lucide Icons |
| **Server & Data** | Nitro / H3 Middleware, SQL Migrations, PGlite |
| **State & Validation** | Zustand, Zod |
| **Tooling** | Vite, Vercel, ESLint, Prettier |

---

## Project Structure

```text
├── migrations/          # Database & auth SQL migrations
├── public/              # Static assets, icons, and creator profile photo
├── scripts/             # Build, preview, migration, and smoke-test scripts
├── server/              # Custom server middleware (PWA & OG cards)
└── src/
    ├── components/      # Editorial UI components (Shell, Stories, ExplainPanel)
    ├── lib/
    │   ├── ai/          # Server-side AI completion handlers
    │   ├── app-data/    # User data connectors & readiness hooks
    │   ├── auth/        # Authentication & session isolation
    │   └── news/        # Feed aggregation, parsing, ranking & classification
    └── routes/          # File-based routes (Home, Regions, Topics, Search, Saved, Story, Settings)
```

---

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Run database migrations:**
   ```bash
   node scripts/migrate.mjs
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

---

## Creator

<table>
  <tr>
    <td align="center" width="140">
      <img src="./public/creator.jpg" width="120" alt="Aditya Solanki" />
    </td>
    <td>
      <h3>Aditya Solanki</h3>
      <p>Developer &amp; Cybersecurity Enthusiast</p>
      <p>
        <a href="https://github.com/1uci1er">GitHub (@1uci1er)</a> &nbsp;·&nbsp;
        <a href="https://instagram.com/1uci1er.sh">Instagram (@1uci1er.sh)</a>
      </p>
    </td>
  </tr>
</table>
