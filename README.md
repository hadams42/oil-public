# Oil Trade Risk Intelligence Dashboard

Interactive dashboard for analyzing global oil trade dependencies, supply concentration risks, geopolitical alignment exposure, and disruption scenario impacts.

## Tech Stack

- **Vite** + **React 19** + **TypeScript 5.9**
- **Tailwind CSS v4** (via `@tailwindcss/vite`)
- **shadcn/ui** (Radix Nova preset)
- **Reagraph** — WebGL 2D/3D network graph
- **Recharts** — bar, radar, scatter, pie/donut charts
- **React Router v7** — hash-based routing
- **Lucide React** — icons

All data is static JSON bundled at build time. No backend required.

## Getting Started

```bash
cd dashboard
pnpm install
pnpm dev
```

Open http://localhost:5173 in your browser.

## Production Build

```bash
pnpm build
```

The `dist/` folder is self-contained and can be deployed to any static web server. Hash-based routing means `index.html` serves all routes — no server-side URL rewriting needed.

## Data Refresh

1. Edit JSON files in `oil/data/`
2. Run `python compute_risk_metrics.py` to regenerate `risk_metrics.json`
3. Run `pnpm sync-data` to copy updated JSON into `src/data/`
4. Rebuild with `pnpm build`

## Pages

| Page | Route | Description |
|------|-------|-------------|
| Overview | `/` | KPI cards, risk heatmap, mini network, vulnerability alerts |
| Network Explorer | `/network` | Interactive Reagraph trade network with config panel |
| Scenario Simulator | `/scenarios` | 8 disruption scenarios with impact charts and comparison mode |
| Supply & Risk | `/supply-risk` | HHI concentration, alignment risk, bilateral leverage |
| Chokepoints | `/chokepoints` | 7 chokepoint profiles with dependency visualization |
| Country Profile | `/country/:entity` | Per-entity deep dive (supply, exports, scenarios, economy, reserves) |
| Resilience Outlook | `/resilience` | Bubble scatter, transition table, reserve ranking, price sensitivity |
