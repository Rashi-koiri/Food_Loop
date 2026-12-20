# FoodLoop – Frontend (Phase 2)

Intelligent Surplus Food Redistribution Platform — React + Vite frontend prototype.

> **Important:** Backend APIs (FastAPI + MySQL) are being developed separately. All metrics, listings, authentication, and AI insights in this build use **local mock/demo data** clearly labelled in the UI. No passwords are stored in `localStorage`.

## Tech Stack

- **React** + **Vite** (JavaScript)
- **React Router DOM** (role-based protected routes + 404)
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **Lucide React** icons
- **Recharts** analytics visualizations
- **React Leaflet + OpenStreetMap** interactive map

## Quick Start

```bash
cd frontend
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Demo Login Accounts

Any password with 6+ characters works in local mock mode. Quick-fill buttons are also available on `/login`.

- **Donor Demo:** `donor@foodloop.demo`
- **NGO Demo:** `ngo@foodloop.demo`
- **Admin Demo:** `admin@foodloop.demo`

## Routes

| Route | Description | Access |
| --- | --- | --- |
| `/` | Marketing landing page | Public |
| `/discover` | Public food discovery & map preview | Public |
| `/login` | Sign in (mock auth) | Public |
| `/register` | Donor / NGO registration | Public |
| `/donor/dashboard` | Donor overview & weekly chart | Protected (`donor`, `admin`) |
| `/donor/donations` | My donations table & history | Protected (`donor`, `admin`) |
| `/donor/add-donation` | Multi-section donation form + image preview | Protected (`donor`, `admin`) |
| `/donor/tracking` | Five-stage donation tracking timeline | Protected (`donor`, `admin`) |
| `/ngo/dashboard` | NGO overview & availability chart | Protected (`ngo`, `admin`) |
| `/ngo/discover` | Filterable discovery + OpenStreetMap | Protected (`ngo`, `donor`, `admin`) |
| `/ngo/requests` | Claimed & completed requests | Protected (`ngo`, `admin`) |
| `/ngo/tracking` | Active pickup tracking | Protected (`ngo`, `admin`) |
| `/ai-insights` | Illustrative AI insights & charts | Protected |
| `/admin/dashboard` | Admin console & NGO verification | Protected (`admin`) |

## Future FastAPI Backend Integration

Copy `.env.example` to `.env`:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK_API=false
```

All API calls are isolated in `src/services/`:
- `api.js` — centralized base URL and HTTP helper
- `authService.js` — authentication (mock)
- `donationService.js` — donations CRUD & claim flow (mock)
- `ngoService.js` — user & NGO verification management (mock)
- `analyticsService.js` — dashboard & AI insight datasets (mock)
