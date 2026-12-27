# FoodLoop Backend

FastAPI backend for **FoodLoop**, a surplus-food redistribution platform connecting **Donors**, **NGOs**, and **Admins**.

> **Important notes:**
> - Storage is currently **temporary in-memory repositories** (all data resets on server restart). See [docs/MYSQL_MIGRATION.md](./docs/MYSQL_MIGRATION.md) and [docs/DATA_MODEL.md](./docs/DATA_MODEL.md) for the planned MySQL swap.
> - Donation **matching is rule-based** (transparent weighted scoring, **NOT AI or ML**).
> - **ML urgency is a placeholder:** `PredictionService` currently raises HTTP `501` ("not available yet"), and `matching_service.py` falls back cleanly to `rule_score` only (`ml_available: false`, ML fields `null`). No trained model is integrated yet — see [docs/ML_INTEGRATION.md](./docs/ML_INTEGRATION.md).

---

## Requirements

- Python 3.12+ (developed on Python 3.14, Windows PowerShell)
- Virtual environment (`backend/venv`)

---

## Setup

Run all commands from the `backend/` folder:

```powershell
# 1. Activate the virtual environment
.\venv\Scripts\Activate.ps1

# 2. Install dependencies (already installed if venv exists)
.\venv\Scripts\python -m pip install -r requirements.txt

# 3. Create your local .env file from the template
Copy-Item .env.example .env
```

Edit `backend/.env` and fill in your own secret key and admin credentials. **Never commit `.env` to Git.**

---

## Environment Variables (names only)

| Variable | Purpose |
|---|---|
| `APP_NAME` | API display title in FastAPI docs |
| `APP_VERSION` | API version string |
| `ENVIRONMENT` | Environment name (e.g. development) |
| `CORS_ORIGINS` | Comma-separated list of allowed frontend origins |
| `JWT_SECRET_KEY` | Signing secret for JWT access tokens |
| `JWT_ALGORITHM` | JWT signing algorithm (e.g. HS256) |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime in minutes |
| `ADMIN_NAME` | Seeded admin display name |
| `ADMIN_EMAIL` | Seeded admin login email |
| `ADMIN_PASSWORD` | Seeded admin login password |
| `SEED_SAMPLE_DATA` | Optional sample donor/donation seeding on startup (`true` / `false`) |
| `REQUIRE_VERIFIED_NGO` | Block unverified/rejected NGOs from requests, accept, and claim (`false` in `.env.example`; set `true` in `.env` for final demo) |

---

## Run the Server

```powershell
.\venv\Scripts\python -m uvicorn app.main:app --reload
```

- Base URL: `http://127.0.0.1:8000`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

---

## Run Tests

```powershell
.\venv\Scripts\python -m pytest -v
```

Automated tests use isolated empty in-memory repositories and mocked settings/prediction services (no `.env` secrets or ML packages required).

---

## Folder Structure

```text
backend/
├── app/
│   ├── core/            # config, dependencies, exceptions, responses, security
│   ├── repositories/    # BaseRepository + in-memory implementations (swappable for MySQL)
│   ├── routers/         # FastAPI route handlers (health, auth, users, donations, requests, matches, tracking, notifications, admin)
│   ├── schemas/         # Pydantic request/response/DB models and enums
│   ├── services/        # Business logic (auth, user, donation, request, matching, prediction placeholder, tracking, notification, admin)
│   └── main.py          # App factory, CORS, exception handlers, lifespan seeding
├── docs/
│   ├── API_DOCS.md                          # Complete endpoint reference & JSON examples
│   ├── DATA_MODEL.md                        # Fields, enums & relationships for MySQL teammate
│   ├── FoodLoop_API.postman_collection.json # Postman v2.1 collection (all 29 endpoints + errors)
│   ├── HOW_IT_WORKS.md                      # Beginner-friendly phase-by-phase guide
│   ├── ML_INTEGRATION.md                    # Guide for integrating the trained ML urgency model
│   ├── MYSQL_MIGRATION.md                   # Guide for replacing in-memory repos with MySQL
│   └── WORKFLOW.md                          # Build plan, hard rules, contracts & checklists
├── tests/               # Full pytest suite (Phases 0–8)
├── .env.example         # Environment variable template (no real secrets)
└── requirements.txt     # Installed backend Python dependencies (no ML packages)
```

---

## Endpoint Overview (29 Endpoints)

| Group | Method & Path | Access | Notes |
|---|---|---|---|
| **Health** | `GET /api/health` | Public | Server health check |
| **Auth** | `POST /api/auth/register` | Public | Register `DONOR` or `NGO` (`ADMIN` blocked) |
| **Auth** | `POST /api/auth/login` | Public | Returns JWT `access_token` + `user` |
| **Auth** | `GET /api/auth/me` | Authenticated | Current user from Bearer token |
| **Users** | `GET /api/users/me` | Authenticated | View own profile |
| **Users** | `PUT /api/users/me` | Authenticated | Update 8 editable profile fields |
| **Donations** | `POST /api/donations` | `DONOR` | Create `LISTED` donation (rule-based urgency) |
| **Donations** | `GET /api/donations` | Public | Filter & discover donations (Haversine radius) |
| **Donations** | `GET /api/donations/{donation_id}` | Public | Single donation detail |
| **Donations** | `PUT /api/donations/{donation_id}` | Owner `DONOR` | Edit while `LISTED` |
| **Donations** | `PATCH /api/donations/{donation_id}/cancel` | Owner `DONOR` | Cancel before pickup (`409` after `PICKED_UP`) |
| **Requests** | `POST /api/requests` | `NGO` | Create open NGO food-need request |
| **Requests** | `GET /api/requests` | `NGO` / `ADMIN` | Own requests (`ADMIN`: all) |
| **Requests** | `PUT /api/requests/{request_id}` | Owner `NGO` | Edit while `OPEN` *(extra endpoint)* |
| **Requests** | `PATCH /api/requests/{request_id}/cancel` | Owner `NGO` | Cancel while `OPEN`/`MATCHED` *(extra endpoint)* |
| **Matches** | `GET /api/matches/recommended` | `NGO` / `DONOR` | Rule-based scoring + ML placeholder slot |
| **Matches** | `POST /api/matches/claim/{donation_id}` | `NGO` | Direct claim without a request *(extra endpoint)* |
| **Matches** | `PATCH /api/matches/{match_id}/accept` | Owner `NGO` | Atomic accept (`RLock`) |
| **Matches** | `PATCH /api/matches/{match_id}/reject` | Owner `NGO` | Reject `PENDING` match (donation stays `LISTED`) |
| **Tracking** | `GET /api/tracking/{match_id}` | Participant / `ADMIN` | Current status & chronological history |
| **Tracking** | `POST /api/tracking/{match_id}` | Role per transition table | Advance status (`ACCEPTED → PICKED_UP → IN_TRANSIT → DELIVERED → COMPLETED`, or `CANCELLED` at `ACCEPTED`) |
| **Notifications** | `GET /api/notifications` | Authenticated | Own alerts + `unread_count` + 3h `DEADLINE_NEAR` check |
| **Notifications** | `PATCH /api/notifications/read-all` | Authenticated | Mark all own alerts read *(extra endpoint)* |
| **Notifications** | `PATCH /api/notifications/{notification_id}/read` | Owner | Mark one alert read |
| **Admin** | `GET /api/admin/dashboard` | `ADMIN` | Real live totals and counts by status |
| **Admin** | `GET /api/admin/users` | `ADMIN` | List/filter users *(extra endpoint)* |
| **Admin** | `PATCH /api/admin/users/{user_id}/verify` | `ADMIN` | Verify or reject NGO *(extra endpoint)* |
| **Admin** | `GET /api/admin/donations` | `ADMIN` | List/filter all donations *(extra endpoint)* |
| **Admin** | `GET /api/admin/matches` | `ADMIN` | List/filter all matches *(extra endpoint)* |

---

## Documentation Links

- [API_DOCS.md](./docs/API_DOCS.md) — full endpoint reference with request/response JSON and frontend auth instructions
- [FoodLoop_API.postman_collection.json](./docs/FoodLoop_API.postman_collection.json) — ready-to-import Postman v2.1 collection
- [DATA_MODEL.md](./docs/DATA_MODEL.md) — entities, fields, enums, and relationships for MySQL
- [MYSQL_MIGRATION.md](./docs/MYSQL_MIGRATION.md) — repository swap guide for MySQL
- [ML_INTEGRATION.md](./docs/ML_INTEGRATION.md) — guide for plugging in the ML teammate's urgency model
- [HOW_IT_WORKS.md](./docs/HOW_IT_WORKS.md) — plain-language walkthrough of Phases 0–9
