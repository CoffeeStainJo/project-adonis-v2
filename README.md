# Adonis — Weight Journey

A premium, dark-mode Progressive Web App for tracking a weight loss journey.
Built with React 19 + Vite, zero runtime dependencies beyond React.

![icon](public/icons/icon-192.png)

## Features

- **Goal setup** — goal weight (kg) and target date, editable anytime
- **Daily weigh-ins** — one entry per calendar day; logging twice on the same
  day overwrites (never duplicates)
- **Dashboard** — animated progress ring, lost / to-go stats, required pace
  (kg/week and kg/day), timeline with today marker, actual 2-week pace check
- **Canvas journey chart** — smooth monotone weight curve with glow, goal line
  + marker, today line, required-path projection, animated data transitions,
  touch/mouse crosshair tooltip
- **Full CRUD** — edit or delete any weigh-in, clear all data (double-confirm)
- **Celebrations** — confetti + banner at first weigh-in, 25/50/75% and goal
  reached; haptic feedback where supported
- **PWA** — installable (manifest + icons), offline app shell via service
  worker, persists everything in `localStorage`
- Mobile-first (optimized for iPhone 16 Pro, safe-area aware) and fully
  responsive up to a two-column desktop layout

## Development

```bash
npm install
npm run dev      # start dev server
npm run build    # production build (service worker active in prod only)
npm run preview  # serve the production build
npm run lint     # oxlint
```

The app is served under the `/project-adonis-v2/` base path (see
`vite.config.js`).

## Architecture

```
src/
  App.jsx                  # state orchestration, sheets, milestones
  hooks/
    useWeightStore.js      # localStorage-backed store (goal + entries)
    useAnimatedNumber.js   # rAF number tweening
  utils/
    dates.js               # local-timezone day keys + formatting
    stats.js               # all derived metrics (progress, pace, timeline)
    motivation.js          # contextual motivational copy
    haptics.js             # vibration wrappers
  components/
    Dashboard.jsx          # layout composition
    ProgressRing.jsx       # animated SVG hero ring
    WeightChart.jsx        # canvas chart (history/goal/timeline/tooltip)
    StatGrid.jsx           # metric tiles
    TimeCard.jsx           # timeline + pace check
    HistoryList.jsx        # CRUD list
    WeighInSheet.jsx       # add/edit bottom sheet
    SettingsSheet.jsx      # goal editing + clear-all
    Onboarding.jsx         # first-run goal setup
    EmptyState.jsx         # pre-first-weigh-in state
    Celebration.jsx        # canvas confetti + banner
    Sheet.jsx, Icons.jsx   # shared primitives
```

Data shape (`localStorage["adonis:v1"]`):

```json
{
  "goal": { "weightKg": 78, "targetDate": "2026-10-09" },
  "entries": [{ "date": "2026-07-11", "weightKg": 86.4 }]
}
```

Entries are kept sorted ascending, one per day — future features (milestone
badges, trend analysis, health-platform sync, multiple goals) can build on
`deriveStats()` and the store without touching the UI.
