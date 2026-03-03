# Inventory Simulator — Production Ramp-Up & Material Planning

Interactive tool for simulating raw material inventory across a multi-SKU production ramp-up. Built for medical device manufacturing planning.

## Features

- **📊 Ramp-Up Grid** — Editable weekly production volumes for 6 SKUs across 27 weeks (Mar–Aug)
- **🔬 Validations** — PQ validation quantities that merge with ramp-up consumption
- **📋 BOM Matrix** — Bill of Materials per SKU × Raw Material with per-RM scrap %
- **📦 Purchase Orders** — Scheduled POs with order date, lead time, and estimated arrival. Toggle each PO on/off
- **📈 Simulation** — Inventory projection chart with stockout detection and KPIs
- **CM ↔ M** — Auto-converts BOM, Stock, and POs when switching units

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173`

## Deploy to Vercel

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → New Project → Import your repo
3. Vercel auto-detects Vite — just click Deploy
4. Done. No configuration needed.

## Tech Stack

- React 18 + Vite
- Zero external UI libraries — pure inline styles
- Single-file component (~560 lines)
