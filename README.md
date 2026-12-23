# EcoTrack

**Measure Today. Reduce Tomorrow. Live Sustainably.**

EcoTrack is a full-stack personal carbon footprint monitoring and sustainability recommendation platform built with **React**, **TypeScript**, **Tailwind CSS**, **Recharts**, **Express**, **Firebase Authentication & Cloud Firestore**, and **Google Gemini AI**.
 
 
 Project URL: https://ecotrack-6312.ai.studio/

---

## Key Features

- **Landing Page & Onboarding** — Public marketing page, Google Sign-In, Email/Password registration/login/reset, and personalized lifestyle onboarding that configures your regional grid emission factor and baseline carbon budget.
- **Interactive Dashboard** — Six live KPI cards (today, weekly, monthly footprint, estimated carbon saved, remaining daily budget, and sustainability score), semicircular daily budget gauge, Recharts line/bar/pie charts, date range filters, AI recommendations, daily challenge, and achievement progress.
- **Carbon Tracking Modules**
  - **Transportation** — 9 modes (car, motorcycle, bus, train, metro, bicycle, walking, EV, flight) with fuel multipliers and carpool passenger splitting.
  - **Food & Diet** — 9 categories (beef, chicken, fish, dairy, vegetables, fruits, grains, plant-based meals, other) with meal types.
  - **Household Energy** — Electricity (kWh), LPG, natural gas, and other fuels with automatic regional grid scaling and optional Carbon Interface API integration.
  - **Natural Language Quick-Fill** — Describe an activity in plain English to pre-fill the logging form via Gemini AI.
- **EcoBot AI Assistant** — Server-side Gemini assistant grounded strictly in your real logged activities and emissions, returning structured advice (title, explanation, estimated impact, difficulty, action steps) with a saveable recommendation library.
- **Carbon Budgets & Gamification** — Daily, weekly, and monthly limits with within/approaching/exceeded alerts, 8 deterministic achievement badges, active logging streaks, and weekly/monthly challenges.
- **Historical Analytics & Activity Management** — Area, stacked bar, and pie visualizations with period comparisons, plus full search, filtering, calculation inspection, edit, and delete controls.
- **Exportable Reports** — Save daily, weekly, monthly, or category report snapshots and export formatted **PDF** (`jsPDF`) and **CSV** files directly from the browser.
- **Light & Dark Mode + Demo Workspace** — Complete dual-theme support and a clearly labeled sample Demo Mode so anyone can explore the dashboard without signing in.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Recharts, Lucide React, jsPDF
- **Backend**: Node.js, Express, TypeScript (`server.ts`), Zod validation, Helmet, CORS, `express-rate-limit`
- **Database & Auth**: Firebase Authentication & Cloud Firestore (hardened owner-scoped `firestore.rules`)
- **AI**: Google Gemini API (`@google/genai`, called exclusively server-side)
- **External API (Optional)**: Carbon Interface API for live electricity emission estimates, with documented regional factor fallbacks

> **Architecture Note**: Because this project runs on Node.js + Express + Vite on port 3000, the live REST API is implemented in `server.ts` alongside Vite middleware in development and static `dist/` serving in production.

---

## Project Structure

```text
├── server.ts                  # Express REST API, rate limiting, Gemini & Carbon Interface integrations
├── firestore.rules            # Hardened Firestore security rules (owner-only access & schema validation)
├── firebase-blueprint.json    # Firestore data model blueprint
├── eslint.config.js           # ESLint configuration including Firebase security rules plugin
├── .env.example               # Environment variable placeholders (no secrets)
├── src/
│   ├── App.tsx                # React Router routes and providers
│   ├── index.css              # Tailwind v4 theme tokens and dark mode variant
│   ├── components/            # EcoTrackLogo, ActivityTrackerModule, ErrorBoundary, ProtectedRoute, SafeImage
│   ├── context/               # AuthContext (Firebase + Demo Mode), ThemeContext
│   ├── layouts/               # DashboardLayout (responsive sidebar, header, banners)
│   ├── pages/                 # Landing, Login, Register, Onboarding, Dashboard, Trackers, EcoBot,
│   │                          # Analytics, Budget, Achievements, History, Reports, Profile, Settings
│   ├── services/              # firebase.ts, firestoreService.ts, api.ts
│   ├── types/                 # Shared TypeScript interfaces
│   ├── utils/                 # emissionFactors.ts, analytics.ts, achievements.ts, demoData.ts
│   └── assets/images/         # Generated editorial photography
└── README.md
```

---

## Backend API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Non-secret status for Gemini AI and Carbon Interface configuration |
| `GET` | `/api/emission-factors` | Documented regional grid factors and item catalog |
| `POST` | `/api/calculate-emissions` | Calculates kg CO₂e via Carbon Interface API (when enabled) or local documented factors |
| `POST` | `/api/ai/recommendations` | Generates personalized recommendations from actual user activity history |
| `POST` | `/api/ai/chat` | Conversational EcoBot Q&A returning structured JSON guidance |
| `POST` | `/api/ai/weekly-report` | Generates concise weekly sustainability report commentary |
| `POST` | `/api/ai/parse-activity` | Parses plain-English activity text into structured tracking fields |

User profile, activity CRUD, budgets, saved recommendations, and report snapshots persist directly in **Cloud Firestore** under hardened `firestore.rules`.

---

## Emission Factor Sources & Methodology

All calculated emissions are clearly presented as **estimates in kg CO₂e**, not exact direct measurements.

- **Electricity Grids**: IEA Global Average 2024 (`0.436 kg/kWh`), US EPA eGRID 2024 (`0.371`), UK DESNZ / DEFRA 2024 (`0.207`), EEA EU-27 2024 (`0.251`), CEA India v20 2024 (`0.716`).
- **Transportation**: UK DESNZ / DEFRA 2024 (adjusted by fuel type, passenger sharing, and regional grid for EVs).
- **Food & Diet**: Poore & Nemecek (2018) / FAO GLEAM / Our World in Data & WRI Cool Food Pledge 2024.
- **Household Fuels**: IPCC 2006 / UK DESNZ / DEFRA 2024.

---

## Getting Started Locally

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in your values:
```bash
cp .env.example .env
```

- `GEMINI_API_KEY` — Required for EcoBot AI, recommendations, weekly reports, and natural-language parsing.
- `CARBON_INTERFACE_API_KEY` — Optional key for live electricity emission estimates from the Carbon Interface API.
- `APP_URL` — Base URL where the app runs (e.g. `http://localhost:3000`).

### 3. Run the development server
```bash
npm run dev
```
The full-stack Express + Vite server runs on `http://localhost:3000`.

### 4. Type-check, lint rules, and build
```bash
npm run lint
npx eslint firestore.rules
npm run build
npm start
```

---

## Firebase Setup Notes

- Ensure `firebase-applet-config.json` contains your Firebase project's web configuration and explicit `firestoreDatabaseId`.
- **Google Sign-In** works out of the box once authorized domains include your app URL.
- **Email/Password Auth**: To allow email registration and login alongside Google Sign-In, enable **Email/Password** in the Firebase Console under **Authentication → Sign-in method**.
- **Security Rules**: Review and test `firestore.rules` before sharing EcoTrack broadly. Rules enforce owner-only reads/writes, verified email addresses for writes, strict field allowlists, and bounded input sizes.

---

## Deployment

- Build the frontend with `npm run build`.
- Deploy the Express server (`npm start` via `tsx server.ts`) to Google Cloud Run, Render, or any Node.js host with `GEMINI_API_KEY` (and optional `CARBON_INTERFACE_API_KEY`) configured as environment variables.
- Keep `firestore.rules` deployed and synced with your Firebase project.

---

## License

Apache-2.0
