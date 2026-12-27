# How the FoodLoop Backend Works

Beginner-friendly documentation for the FoodLoop backend. A new section is filled in at the end of each phase covering: purpose, files created, what each function does, the request flow, and example request/response JSON.

---

## Glossary

- **JWT (JSON Web Token):** A signed digital pass created when a user logs in. It carries basic info (like user ID, role, and expiry time). The client sends it with future requests so the server knows who is calling without asking for the password again.
- **Hashing:** A one-way mathematical scramble applied to passwords (we use Argon2) before storing them. You cannot reverse a hash back into the original password; to check a login password, you hash it the same way and compare the results.
- **Route:** A URL path and HTTP method (for example `GET /api/health` or `POST /api/auth/login`) that the backend listens to. Routes handle HTTP input/output only and do not hold business rules.
- **Schema:** A Pydantic model that defines the exact shape and validation rules for request data (what comes in) and response data (what goes out).
- **Service:** The layer that holds the app's business rules and logic (for example checking deadlines, preventing duplicate accepts, or running rule-based matching). Routes call services.
- **Repository:** The layer responsible for storing and reading data. Right now it uses temporary in-memory storage, behind an interface so a MySQL repository can replace it later without changing routes or services.
- **Status code:** A 3-digit HTTP number returned with every response to show what happened:
  - `200` OK — request succeeded
  - `201` Created — a new resource was created
  - `400` Bad Request — the request could not be processed (invalid rule or state)
  - `401` Unauthorized — missing, invalid, or expired authentication token
  - `403` Forbidden — logged in, but not allowed to do this action
  - `404` Not Found — the requested item does not exist
  - `409` Conflict — conflicts with the current state (for example duplicate email or already accepted)
  - `422` Unprocessable Entity — input data failed validation

---

## Phase 0 - Setup

### Purpose
Set up the foundation of the FoodLoop FastAPI backend so future features (auth, donations, matching, tracking, notifications, admin) plug cleanly into the same structure, configuration, response format, error handling, and storage pattern.

### Files Created
- `backend/.env.example` — template showing all environment variables with safe placeholder values (copy this to `.env` for local secrets).
- `backend/app/main.py` — creates the FastAPI app, enables CORS, attaches global exception handlers, and registers routers.
- `backend/app/core/config.py` — loads settings from environment variables / `.env` using `pydantic-settings`.
- `backend/app/core/responses.py` — helper functions so every endpoint returns the same JSON shape (`success`, `message`, `data` or `errors`).
- `backend/app/core/exceptions.py` — custom error classes and global exception handlers for consistent JSON errors (including readable `422` validation errors).
- `backend/app/routers/health.py` — exposes `GET /api/health` to confirm the server is alive.
- `backend/app/repositories/base.py` — abstract `BaseRepository` interface defining standard CRUD methods so a MySQL repository can replace in-memory storage later.
- `backend/app/repositories/in_memory.py` — thread-safe dictionary-backed `InMemoryRepository` implementing `BaseRepository`.
- `backend/app/__init__.py`, `app/core/__init__.py`, `app/schemas/__init__.py`, `app/routers/__init__.py`, `app/services/__init__.py`, `app/repositories/__init__.py`, `tests/__init__.py` — Python package markers so folders can be imported cleanly.
- `backend/tests/test_health.py` — automated tests for health check, `/docs`, CORS, `404`, `422`, custom exceptions, and the in-memory repository.

### What Each Function / Class Does
- **`app/core/config.py`**
  - `Settings`: reads app name, version, environment, `CORS_ORIGINS`, and placeholders for JWT and admin env values from `backend/.env`.
  - `Settings.cors_origins_list`: turns the comma-separated `CORS_ORIGINS` string into a Python list of URLs.
  - `get_settings()`: returns a cached `Settings` object so the `.env` file is only parsed once.
- **`app/core/responses.py`**
  - `success_response(data, message, status_code)`: wraps successful output in `{"success": true, "message": "...", "data": ...}`.
  - `error_response(message, errors, status_code, headers)`: wraps error output in `{"success": false, "message": "...", "errors": [...]}`.
- **`app/core/exceptions.py`**
  - `AppException`: base error class holding `message`, `status_code`, `errors`, and optional `headers`.
  - `BadRequestException` (400), `UnauthorizedException` (401), `ForbiddenException` (403), `NotFoundException` (404), `ConflictException` (409): readable subclasses services can raise.
  - `_format_validation_error(err)`: turns Pydantic's raw validation error into `{"field": "...", "message": "..."}`.
  - `register_exception_handlers(app)`: hooks handlers onto FastAPI for `AppException`, HTTP errors (like 404), validation errors (422), and unexpected server errors (500, without leaking internal tracebacks).
- **`app/repositories/base.py`**
  - `BaseRepository`: defines `get_by_id`, `list_all`, `create`, `update`, `delete`, and `clear`. Any future MySQL repository will implement these same methods.
- **`app/repositories/in_memory.py`**
  - `InMemoryRepository`: stores items in a Python dictionary keyed by ID, uses `deepcopy` so callers cannot accidentally modify stored records in place, and uses `RLock` so simultaneous updates stay safe.
  - `_extract_id(item)`: reads the ID field from either a `dict` or an object/model.
- **`app/routers/health.py`**
  - `health_check()`: handles `GET /api/health` and returns healthy status plus basic app metadata.
- **`app/main.py`**
  - `create_app()`: builds the FastAPI app, adds `CORSMiddleware` for the React frontend URL, registers exception handlers, and includes `health_router`.
  - `app`: the module-level FastAPI instance Uvicorn runs (`app.main:app`).

### Request Flow
1. A client (browser, React app, Swagger `/docs`, or Postman) sends an HTTP request to Uvicorn (for example `GET /api/health`).
2. `CORSMiddleware` checks the `Origin` header against `settings.cors_origins_list` (default `http://localhost:5173`).
3. FastAPI matches the URL to a router function (or raises a 404/405/422 error).
4. If the route succeeds, it returns `success_response(...)`.
5. If an error occurs anywhere, the matching global exception handler catches it and returns `error_response(...)`.

### Example Request / Response JSON

**Request:** `GET /api/health` (no body)

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "FoodLoop API is running",
  "data": {
    "status": "healthy",
    "app": "FoodLoop API",
    "version": "0.1.0",
    "environment": "development"
  }
}
```

**Request:** `GET /api/does-not-exist`

**Response (`404 Not Found`):**
```json
{
  "success": false,
  "message": "Not Found",
  "errors": ["Not Found"]
}
```

**Example Validation Error (`422 Unprocessable Entity`):**
```json
{
  "success": false,
  "message": "Validation failed. Please check the submitted fields.",
  "errors": [
    {
      "field": "quantity",
      "message": "Input should be greater than 0"
    }
  ]
}
```

## Phase 1 - Authentication

### Purpose
Let donors and NGOs safely create accounts, log in with a password, receive a signed JWT access token, and access protected endpoints. Also seeds the first `ADMIN` account from environment variables (`backend/.env`) on server startup so nobody can self-register as an admin.

### Files Created / Updated
- `backend/app/core/security.py` — Argon2 password hashing/verification (`pwdlib`) and JWT creation/decoding (`PyJWT`).
- `backend/app/schemas/auth.py` — Pydantic models for register, login, internal user storage (`UserInDB`), and safe public user output (`UserResponse`).
- `backend/app/repositories/user_repository.py` — abstract `UserRepository` interface (adds `get_by_email`) and thread-safe `InMemoryUserRepository`.
- `backend/app/services/auth_service.py` — business logic for registering users, logging in, and seeding the initial `ADMIN`.
- `backend/app/core/dependencies.py` — FastAPI dependencies (`get_user_repository`, `get_auth_service`, `get_current_user`, `require_role(...)`) and `HTTPBearer` for Swagger's **Authorize** button.
- `backend/app/routers/auth.py` — HTTP endpoints `POST /api/auth/register`, `POST /api/auth/login`, and example protected route `GET /api/auth/me`.
- `backend/app/main.py` — added `lifespan` startup hook to seed the initial `ADMIN` and registered `auth_router`.
- `backend/tests/test_auth.py` — 11 automated tests covering registration, duplicate emails, `ADMIN` blocking, validation, login, wrong/short passwords, missing/invalid/expired tokens, startup admin seed, and role enforcement.
- `backend/docs/API_DOCS.md` — started the API docs with auth examples, frontend-to-API field-name mapping table, and frontend integration notes.

### What Each Function / Class Does
- **`app/core/security.py`**
  - `hash_password(plain_password)`: scrambles a password using Argon2 before storing it.
  - `verify_password(plain_password, hashed_password)`: safely checks if a login password matches the stored Argon2 hash.
  - `create_access_token(user_id, role, ...)`: creates a signed JWT containing `sub` (user ID), `role`, `iat` (issued time), and `exp` (expiry time from `.env`).
  - `decode_access_token(token, ...)`: verifies the JWT signature and expiry, raising `401` if expired, invalid, or missing required claims.
- **`app/schemas/auth.py`**
  - `RegisterRequest`: validates `snake_case` fields, accepts case-insensitive `role` (`donor`/`DONOR`, `ngo`/`NGO`), blocks `ADMIN`, enforces 8-character password minimum, requires `organization_name` for `NGO`, and validates optional `latitude`/`longitude` ranges.
  - `LoginRequest`: validates email and non-empty password (no minimum length rule on login).
  - `UserResponse`: the public user shape returned by the API — never contains `password` or `password_hash`.
  - `UserInDB`: extends `UserResponse` internally with `password_hash` for repository storage.
- **`app/repositories/user_repository.py`**
  - `UserRepository`: interface extending `BaseRepository` with `get_by_email(email)`.
  - `InMemoryUserRepository`: in-memory implementation supporting case-insensitive email lookup.
- **`app/services/auth_service.py`**
  - `register_user(payload)`: checks duplicate email (`409`), hashes password with Argon2, sets `verified=False` and `status=PENDING_VERIFICATION` for NGOs (`true`/`ACTIVE` for donors), saves user, and returns `UserResponse`.
  - `login_user(payload)`: looks up user, verifies Argon2 password hash (generic `401` on failure), generates JWT, returns `{access_token, token_type, user}`.
  - `seed_initial_admin()`: creates the first `ADMIN` from `.env` on startup if configured and not already present (logs a warning if env values are missing; never logs passwords).
- **`app/core/dependencies.py`**
  - `get_current_user`: reads `Authorization: Bearer <token>`, decodes JWT, loads the user from the repository, and returns `UserResponse` (or raises `401`).
  - `require_role(*allowed_roles)`: returns a dependency that allows only users whose role is in the list (otherwise raises `403`).
- **`app/routers/auth.py`**
  - `register` (`POST /api/auth/register`) → `201 Created`
  - `login` (`POST /api/auth/login`) → `200 OK`
  - `get_me` (`GET /api/auth/me`) → `200 OK` (requires valid Bearer JWT)

### Request Flow
1. **Register:** Client sends JSON → `RegisterRequest` validates fields & role → `auth_router.register` calls `auth_service.register_user` → service checks duplicate email via `user_repo.get_by_email`, hashes password with Argon2, stores `UserInDB` via `user_repo.create` → returns `UserResponse` (without password).
2. **Login:** Client sends email/password → `LoginRequest` validates → `auth_service.login_user` checks user and Argon2 hash → `create_access_token` builds JWT → returns `{access_token, token_type: "bearer", user}`.
3. **Protected request:** Client sends `Authorization: Bearer <token>` → `get_current_user` extracts & decodes JWT → loads user by `sub` from `user_repo` → route runs with `current_user` (and `require_role` checks permissions if needed).

### Example Request / Response JSON

**Register (`POST /api/auth/register`):**
```json
{
  "name": "Ananya Chatterjee",
  "email": "ananya@example.com",
  "password": "StrongPassword123",
  "role": "donor",
  "phone": "+91 98765 43210",
  "address": "24 Park Street, Kolkata 700016"
}
```
Response (`201 Created`):
```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "id": "usr-a1b2c3d4e5f6",
    "name": "Ananya Chatterjee",
    "email": "ananya@example.com",
    "phone": "+91 98765 43210",
    "role": "DONOR",
    "organization_name": null,
    "organization_address": null,
    "registration_number": null,
    "address": "24 Park Street, Kolkata 700016",
    "latitude": null,
    "longitude": null,
    "verified": true,
    "status": "ACTIVE",
    "created_at": "2026-12-24T02:10:00.123456Z"
  }
}
```

**Login (`POST /api/auth/login`):**
```json
{
  "email": "ananya@example.com",
  "password": "StrongPassword123"
}
```
Response (`200 OK`):
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIs...",
    "token_type": "bearer",
    "user": {
      "id": "usr-a1b2c3d4e5f6",
      "name": "Ananya Chatterjee",
      "email": "ananya@example.com",
      "phone": "+91 98765 43210",
      "role": "DONOR",
      "organization_name": null,
      "organization_address": null,
      "registration_number": null,
      "address": "24 Park Street, Kolkata 700016",
      "latitude": null,
      "longitude": null,
      "verified": true,
      "status": "ACTIVE",
      "created_at": "2026-12-24T02:10:00.123456Z"
    }
  }
}
```

See [API_DOCS.md](./API_DOCS.md) for full error examples, the frontend field-name mapping table, and frontend integration steps.

## Phase 2 - User APIs

### Purpose
Let logged-in users view and update their own profile details (`GET /api/users/me` and `PUT /api/users/me`) while strictly protecting account fields like `role`, `email`, `verified`, `status`, `id`, `created_at`, and passwords.

### Files Created / Updated
- `backend/app/schemas/user.py` — `UpdateProfileRequest` schema with the 8 optional editable fields, `extra="forbid"` to reject forbidden/unknown fields with `422`, and `email` allowed only for the unchanged-email check.
- `backend/app/services/user_service.py` — `UserService` with `get_profile` and `update_profile` (enforces the email rule, non-nullable fields, and NGO `organization_name` rule).
- `backend/app/routers/users.py` — HTTP routes `GET /api/users/me` and `PUT /api/users/me` (protected by `get_current_user`).
- `backend/app/core/dependencies.py` — added `get_user_service`.
- `backend/app/main.py` — registered `users_router`.
- `backend/tests/test_users.py` — 17 automated tests (unauthorized access, partial/full updates, clearing nullable fields, NGO `organization_name` guard, email rule, and all forbidden/unknown fields).
- `backend/docs/API_DOCS.md` — added `GET`/`PUT /api/users/me` examples and Phase 2 frontend notes.

### What Each Function / Class Does
- **`app/schemas/user.py`**
  - `UpdateProfileRequest`: accepts any subset of `name`, `phone`, `address`, `organization_name`, `organization_address`, `registration_number`, `latitude`, `longitude`, plus optional `email`. Rejects any other field (`id`, `role`, `verified`, `status`, `created_at`, `password`, `password_hash`, `city`, `area`, etc.) with `422` naming the field.
- **`app/services/user_service.py`**
  - `get_profile(user_id)`: loads the user from `UserRepository` and returns `UserResponse` (without `password_hash`).
  - `update_profile(user_id, payload)`:
    1. Checks `email` if sent: ignores it if unchanged (case-insensitive), or raises `422 "Email cannot be changed"` if different or `null`.
    2. Checks required fields (`name`, `phone`, `address`) cannot be set to `null`.
    3. Ensures `NGO` accounts cannot clear `organization_name` to empty or `null`.
    4. Copies the user record with only the updated fields and saves it via `user_repo.update`.
- **`app/routers/users.py`**
  - `get_my_profile` (`GET /api/users/me`) → `200 OK`
  - `update_my_profile` (`PUT /api/users/me`) → `200 OK`

### Request Flow
1. Client sends `GET` or `PUT /api/users/me` with `Authorization: Bearer <access_token>`.
2. `get_current_user` verifies the JWT and loads the user (`401` if missing/invalid/expired).
3. For `PUT`, Pydantic validates the body against `UpdateProfileRequest` (`422` on invalid values or any forbidden/unknown field).
4. The router calls `UserService`, which checks business rules and calls `UserRepository`.
5. The router returns `{"success": true, "message": "...", "data": <UserResponse>}`.

### Example Request / Response JSON

**Request:** `PUT /api/users/me`
```json
{
  "name": "Ananya Kitchen Lead",
  "phone": "+91 90000 11111",
  "organization_name": "Saffron Courtyard",
  "latitude": 22.5419,
  "longitude": 88.3526
}
```

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "id": "usr-a1b2c3d4e5f6",
    "name": "Ananya Kitchen Lead",
    "email": "ananya@example.com",
    "phone": "+91 90000 11111",
    "role": "DONOR",
    "organization_name": "Saffron Courtyard",
    "organization_address": null,
    "registration_number": null,
    "address": "24 Park Street, Kolkata 700016",
    "latitude": 22.5419,
    "longitude": 88.3526,
    "verified": true,
    "status": "ACTIVE",
    "created_at": "2026-12-24T02:10:00.123456Z"
  }
}
```

**Different Email Error (`422 Unprocessable Entity`):**
```json
{
  "success": false,
  "message": "Email cannot be changed",
  "errors": [
    {
      "field": "email",
      "message": "Email cannot be changed"
    }
  ]
}
```

## Phase 3 - Donations

### Purpose
Allow verified/logged-in `DONOR` accounts to list surplus food donations, allow anyone to discover and filter donations (including nearby distance search with the Haversine formula), enforce ownership and edit/cancel rules, compute a **rule-based** urgency score (NOT ML), and leave a clean placeholder interface (`PredictionService`) for the future ML model.

### Files Created / Updated
- `backend/app/schemas/donation.py` — enums (`FoodCategory`, `FoodType`, `DonationUnit`, `DonationStatus`, `UrgencyLevel`), IST→UTC datetime conversion, `image_url` validation (no base64), create/update/DB/response models with UTC `Z` serialization.
- `backend/app/repositories/donation_repository.py` — `DonationRepository` interface and thread-safe `InMemoryDonationRepository`.
- `backend/app/services/donation_service.py` — `haversine_distance_km`, `calculate_rule_based_urgency` (simple rules, NOT ML), `get_effective_status` (marks overdue `LISTED` donations as `EXPIRED`), `DonationService`, and optional `SEED_SAMPLE_DATA` seeding (2 sample donors with random unguessable passwords + 5 Kolkata/Howrah donations with relative deadlines).
- `backend/app/services/prediction_service.py` — Rule 9 placeholder interface `PredictionService` (5 inputs matching `ml/predict.py` + `predict_demand`) and `PlaceholderPredictionService` returning HTTP `501` (never imports `ml/` or returns fake predictions).
- `backend/app/routers/donations.py` — `POST /api/donations`, `GET /api/donations`, `GET /api/donations/{id}`, `PUT /api/donations/{id}`, `PATCH /api/donations/{id}/cancel`.
- `backend/app/core/config.py` & `backend/.env.example` — added `SEED_SAMPLE_DATA=false`.
- `backend/app/core/dependencies.py` & `backend/app/main.py` — wired donation repository, service, prediction placeholder, router, and startup sample seeding when `SEED_SAMPLE_DATA=true`.
- `backend/tests/test_donations.py` — 7 comprehensive tests covering auth/roles, validation, IST→UTC conversion, ownership, edit/cancel locks, `EXPIRED` status, Haversine radius sorting, `SEED_SAMPLE_DATA`, and the Rule 9 `501` stub.
- `backend/docs/API_DOCS.md` — added all Phase 3 endpoints, full field-name mapping table (Frontend → SQL → ML → API), and status-mapping table.

### Key Concepts Explained Simply
- **Haversine formula (`haversine_distance_km`):** calculates the real-world straight-line distance in kilometers between two GPS points (`latitude`, `longitude`) on Earth's curved surface. When you filter by `latitude`, `longitude`, and `radius_km`, the API keeps only donations inside that radius and sorts closest first.
- **Rule-based urgency (NOT ML):** checks how many hours are left before `pickup_deadline`:
  - `<= 2h` → `95` (`HIGH`), `<= 4h` → `85` (`HIGH`), `<= 8h` → `70` (`MEDIUM`), `<= 24h` → `45` (`MEDIUM`), `<= 72h` → `25` (`LOW`), `> 72h` → `10` (`LOW`), overdue `<= 0h` → `100` (`HIGH` and shown as `EXPIRED` if still `LISTED`).
- **Timezone rule (IST → UTC):** if a client sends a datetime without a timezone (like `"2026-12-25T18:30:00"`), the backend treats it as **IST (UTC+5:30)** and converts it to **UTC** (`"2026-12-25T13:00:00Z"`). If the client already includes `Z` or an offset like `+05:30`, it converts that to UTC too. Every response ends in `Z`.
- **Sample seeding (`SEED_SAMPLE_DATA`):** off by default so automated tests always start with an empty store. Turn it on in your local `.env` to load 5 sample Kolkata/Howrah listings owned by 2 sample donors (whose passwords are generated randomly in memory at startup and never stored or printed).

### Request Flow
1. **Create:** `DONOR` sends `POST /api/donations` with Bearer JWT → `require_role(UserRole.DONOR)` checks auth & role → Pydantic validates fields, units, `image_url`, and IST→UTC dates → `DonationService` checks `pickup_deadline` is in the future → saves via `DonationRepository` → returns `201` with `LISTED` and rule-based urgency.
2. **Discover:** Anyone sends `GET /api/donations?...` → `DonationService` loads items, computes `EXPIRED` and rule-based urgency, applies filters and optional Haversine distance, sorts, and returns `200`.
3. **Edit / Cancel:** `DONOR` calls `PUT` or `PATCH /cancel` → service verifies ownership (`403`), edit lock (`LISTED` only → `409`), or cancel lock (blocked once picked up/completed/cancelled/expired → `409`).

See [API_DOCS.md](./API_DOCS.md) for complete Phase 3 JSON examples, field-name mapping table, and status-mapping table.

## Phase 4 - NGO Requests

### Purpose
Let **NGOs** post, view, edit, and cancel **open food-need requests** (for example: *"we need 30 kg of veg cooked meals by 6:30 PM"*), which **Phase 5** will match against donor donations. Also lets **ADMINs** view all requests, and adds the `REQUIRE_VERIFIED_NGO` safety toggle.

### Files Created / Updated
- `backend/app/schemas/request.py` — `RequestStatus`, `NgoRequestCreate`, `NgoRequestUpdate`, `NgoRequestInDB`, `NgoRequestResponse` (reusing Phase 3 enums and IST → UTC `Z` conversion).
- `backend/app/repositories/request_repository.py` — `RequestRepository` interface and thread-safe `InMemoryRequestRepository`.
- `backend/app/services/request_service.py` — `RequestService` enforcing `REQUIRE_VERIFIED_NGO`, location fallback, `EXPIRED` virtual status, ownership checks, edit/cancel locks, and query filters.
- `backend/app/routers/requests.py` — `POST /api/requests`, `GET /api/requests`, `PUT /api/requests/{request_id}`, `PATCH /api/requests/{request_id}/cancel`.
- `backend/app/core/config.py` & `backend/.env.example` — added `REQUIRE_VERIFIED_NGO=false`.
- `backend/app/core/dependencies.py` & `backend/app/main.py` — wired request repository, service, and router.
- `backend/tests/test_requests.py` — 7 test suites covering roles, validation, IST→UTC, location fallback, ownership, edit/cancel locks, `EXPIRED`, filters, and both `REQUIRE_VERIFIED_NGO=false` and `REQUIRE_VERIFIED_NGO=true`.
- `backend/docs/API_DOCS.md` — added all Phase 4 endpoints, field-name mapping notes, frontend/DB notes, and the `REQUIRE_VERIFIED_NGO` note.

### Key Rules Explained Simply
- **Location fallback:** if the NGO sends `latitude` + `longitude` on the request, we use those. Otherwise, we copy them from the NGO's profile. If neither has coordinates, we save `null` / `null` (allowed).
- **Unverified NGO guard (`REQUIRE_VERIFIED_NGO`):** defaults to `false` for easy testing until Phase 8 builds admin verification. When set to `true`, unverified NGOs (`verified: false`) get `403 "Your NGO account must be verified by an admin before creating requests."`
- **Edit & Cancel locks:**
  - `PUT /api/requests/{id}`: owner NGO only, **`OPEN` only** (blocked with `409` if `MATCHED`, `FULFILLED`, `CANCELLED`, or `EXPIRED`).
  - `PATCH /api/requests/{id}/cancel`: owner NGO only, allowed when `OPEN` or `MATCHED` (blocked with `409` if `FULFILLED`, already `CANCELLED`, or `EXPIRED`).
- **Visibility:** `NGO` sees **only own** requests; `ADMIN` sees **all** requests; `DONOR` gets `403`.

### Request Flow (`POST /api/requests`)
```text
NGO (with Bearer token)
   → Router (checks token & NGO role)
      → Schema (checks enums, quantity > 0, lat/lng pair, converts IST -> UTC)
         → Service (checks REQUIRE_VERIFIED_NGO, checks needed_by in future, applies location fallback)
            → Repository (saves request in memory with status OPEN)
               → Standard JSON response ({success: true, message, data}, 201)
```

See [API_DOCS.md](./API_DOCS.md) for full JSON examples, field notes, and the DB/frontend notes.

## Phase 5 - Rule-Based Matching and Match Management

### Purpose
Score donor donations against NGO food-need requests using transparent **rule-based weights** (NOT AI or ML), blend in ML urgency strictly via `PredictionService` (falling back cleanly to `rule_score` while the placeholder returns "not available yet"), and let NGOs safely accept, reject, or directly claim donations without double-booking.

### Files Created / Updated
- `backend/app/schemas/match.py` — `MatchStatus`, `MatchInDB`, `MatchResponse` with `rule_score`, `ml_urgency`, `ml_probability`, `ml_probabilities`, `ml_available`, `final_score`, `reasons`, `distance_km`, and UTC `Z` timestamps.
- `backend/app/repositories/match_repository.py` — `MatchRepository` interface (`find_by_pair`, `list_by_donation`, `list_by_ngo`, `list_by_donor`) + thread-safe `InMemoryMatchRepository`.
- `backend/app/services/matching_service.py` — top-level rule weights, `FINAL_RULE_WEIGHT = 0.75` / `FINAL_ML_WEIGHT = 0.25`, `PredictionService` call with strict null fallback, no-duplicate upsert on `recommended`, shared `RLock` protecting concurrent accepts/claims.
- `backend/app/routers/matches.py` — `GET /api/matches/recommended`, `POST /api/matches/claim/{donation_id}`, `PATCH /api/matches/{match_id}/accept`, `PATCH /api/matches/{match_id}/reject`.
- `backend/app/core/dependencies.py` & `backend/app/main.py` — wired match repository, shared lock, matching service, and router.
- `backend/tests/test_matching.py` — 6 test suites including mocked `PredictionService` (both label returned & unavailable fallback), missing coordinates, no-duplicate upsert, permissions, expiry, direct claim, and multi-threaded concurrent accepts (`[200, 409]`).
- `backend/docs/ML_INTEGRATION.md` — exact guide for the ML teammate to plug in the trained urgency model later.
- `backend/docs/API_DOCS.md` — Phase 5 endpoints, JSON examples, and frontend/DB notes.

### Key Rules Explained Simply
- **No duplicates:** calling `GET /api/matches/recommended` twice updates the existing `PENDING` match for the same `(donation_id, request_id)` pair instead of creating duplicates.
- **Donation status stays clean:** donations **stay `LISTED`** while matches are `PENDING` and when rejected; they become **`ACCEPTED`** only when an NGO accepts (or directly claims).
- **Two NGOs accepting at the same time:** a shared `threading.RLock()` makes the check-and-update atomic so **exactly one gets `200 OK`** and the other gets **`409 Conflict`**.
- **Missing coordinates:** `distance_km` is `null`, distance gets neutral half-points (`7.5 / 15`), and ML is skipped cleanly (never invents `0.0` km).
- **Placeholder ML fallback:** until the ML teammate implements `PredictionService`, `ml_available` is `false`, ML fields are `null`, and `final_score == rule_score`.

### Request Flow (`GET /api/matches/recommended`)
```text
NGO or Donor (with Bearer token)
   → Router (checks token & NGO/DONOR role)
      → MatchingService (loads LISTED donations + OPEN requests)
         → Rule-based scoring (category, veg/non-veg, quantity, distance, deadline, notes)
         → Calls PredictionService.predict_urgency(...) (or falls back to rule_score only)
         → Upserts PENDING matches (no duplicates; donations stay LISTED)
            → Sorts by final_score descending
               → Standard JSON response ({success: true, message, data}, 200)
```

See [API_DOCS.md](./API_DOCS.md) and [ML_INTEGRATION.md](./ML_INTEGRATION.md) for full details.

## Phase 6 - Donation Tracking

### Purpose
Track accepted matches step by step from pickup to completion (`ACCEPTED → PICKED_UP → IN_TRANSIT → DELIVERED → COMPLETED`, plus `CANCELLED` at `ACCEPTED`), recording a full timestamped history with who made each change.

### Files Created / Updated
- `backend/app/schemas/tracking.py` — `TrackingStatus`, `TrackingUpdateRequest`, `TrackingHistoryEntry`, `TrackingResponse` (UTC `Z` timestamps).
- `backend/app/repositories/tracking_repository.py` — `TrackingRepository` interface + thread-safe `InMemoryTrackingRepository` (`list_by_match`).
- `backend/app/services/tracking_service.py` — single `ALLOWED_TRANSITIONS` table enforcing every valid move and role permission, plus `record_initial_accepted` and `cancel_accepted_match_by_donor`.
- `backend/app/routers/tracking.py` — `GET /api/tracking/{match_id}` and `POST /api/tracking/{match_id}`.
- `backend/app/services/matching_service.py` — records the initial `ACCEPTED` history entry on accept/claim.
- `backend/app/services/donation_service.py` — syncs match, request, and tracking history when a donor cancels an `ACCEPTED` donation via Phase 3 `PATCH /api/donations/{id}/cancel`.
- `backend/app/core/dependencies.py` & `backend/app/main.py` — wired tracking repo, service, shared lock, and router.
- `backend/tests/test_tracking.py` — 18 tests covering full valid lifecycle, every invalid jump & backwards move, terminal states, non-trackable matches, permissions, NGO vs donor cancel at `ACCEPTED`, and Phase 3 cancel blocked after `PICKED_UP`.

### Flowchart (`POST /api/tracking/{match_id}`)
```text
NGO, Donor, or Admin (with Bearer token)
   → Router (checks token, reads match_id & body)
      → Schema (checks status enum & optional note)
         → TrackingService (acquires shared lock)
            → Checks participant / ADMIN (403) & trackable match (409)
            → Checks ALLOWED_TRANSITIONS table (409 on jump/backwards/terminal)
            → Checks role allowed for this step (403)
            → Updates donation status (+ request FULFILLED on COMPLETED, or NGO vs Donor cancel rule)
            → Appends history entry (from, to, actor, note, UTC timestamp)
               → Standard JSON response ({success: true, message, data}, 200)
```

See [API_DOCS.md](./API_DOCS.md) for the transition table, JSON examples, `pickup_scheduled → ACCEPTED` note, and DB `tracking_history` table schema.

## Phase 7 - Notifications

### Purpose
Automatically notify donors and NGOs about important events (new match, accept, reject, delivery status update, donation/request cancellation, and upcoming pickup deadlines) without spamming duplicates, leaking private data, or notifying people about actions they just performed themselves.

### Files Created / Updated
- `backend/app/schemas/notification.py` — `NotificationType`, `NotificationInDB` (with private `dedupe_key`), `NotificationResponse` (excludes `dedupe_key`, UTC `Z`), `NotificationListResponse` (`unread_count` + `notifications`).
- `backend/app/repositories/notification_repository.py` — `NotificationRepository` interface + thread-safe `InMemoryNotificationRepository` (`list_by_user`, `exists_by_dedupe_key`, `mark_all_read_for_user`).
- `backend/app/services/notification_service.py` — `DEADLINE_NEAR_HOURS = 3`, `check_deadline_near_for_user`, `list_notifications`, `mark_as_read`, `mark_all_as_read`, and event helpers (`notify_match_found`, `notify_match_accepted`, `notify_match_rejected`, `notify_status_changed`, `notify_donation_cancelled`, `notify_request_cancelled`).
- `backend/app/routers/notifications.py` — `GET /api/notifications` (`?unread_only=true`), `PATCH /api/notifications/read-all` (extra endpoint), `PATCH /api/notifications/{notification_id}/read`.
- Optional `notification_service=None` injected into `DonationService`, `RequestService`, `MatchingService`, and `TrackingService` so all 73 earlier tests keep passing untouched.
- `backend/app/core/dependencies.py` & `backend/app/main.py` — wired notification repo, service, and router.
- `backend/tests/test_notifications.py` — 8 test suites (81 passed total across Phases 0–7).

### Key Rules Explained Simply
- **No self-notifications:** if an NGO accepts a match, only the **donor** gets `MATCH_ACCEPTED`. If a donor marks `COMPLETED`, only the **NGO** gets `STATUS_CHANGED`. (`ADMIN` status changes notify both.)
- **No duplicate `MATCH_FOUND`:** sent to the **NGO only** when a brand-new `PENDING` match is created, never when refreshing `GET /api/matches/recommended`.
- **No scheduler needed for `DEADLINE_NEAR`:** whenever you call `GET /api/notifications`, the service checks active donations expiring within `3` hours and saves one alert per `(donation_id, user_id)` using an internal `dedupe_key` (never shown in JSON).
- **Privacy rule:** messages contain only the food name and event summary — never passwords, secrets, phone numbers, or emails.
- **Extra endpoint:** `PATCH /api/notifications/read-all` matches the React header's **"Mark all read"** button and only updates the logged-in user's own notifications.

### Flowchart (`GET /api/notifications`)
```text
User (with Bearer token)
   → Router (checks token, reads optional unread_only)
      → NotificationService
         → Checks active donations expiring within 3h (creates DEADLINE_NEAR once per dedupe_key)
         → Fetches user's own notifications (newest first) + total unread_count
            → Strips internal dedupe_key via NotificationResponse
               → Standard JSON response ({success: true, message, data}, 200)
```

See [API_DOCS.md](./API_DOCS.md) for all Phase 7 endpoints, JSON examples, `message → detail` / `is_read → !unread` frontend mapping, and the DB `notifications` table schema.

## Phase 8 - Admin

### Purpose
Give platform **ADMIN** accounts real live counts of users, donations, requests, matches, and notifications, plus read/filter views and the ability to **verify or reject NGOs**.

### Files Created / Updated
- `backend/app/schemas/auth.py` — added `REJECTED` to `UserStatus`.
- `backend/app/schemas/admin.py` — `VerifyAction` (`verify` / `reject`), `VerifyUserRequest` (defaults to `verify`), `AdminDashboardResponse`.
- `backend/app/services/admin_service.py` — `AdminService` computing real live counts (effective status for donations & requests), filtered user/donation/match listings, and NGO `verify` / `reject`.
- `backend/app/routers/admin.py` — router-level `require_role(UserRole.ADMIN)` protecting all 5 endpoints: `GET /api/admin/dashboard`, `GET /api/admin/users`, `PATCH /api/admin/users/{user_id}/verify`, `GET /api/admin/donations`, `GET /api/admin/matches`.
- `backend/app/core/dependencies.py` & `backend/app/main.py` — wired `get_admin_service` and registered `admin_router`.
- `backend/tests/test_admin.py` — 5 test suites covering `401`/`403` guards, real counts incl. `EXPIRED`, all filters, `404`/`409`/`422` verify/reject rules, and the full `REQUIRE_VERIFIED_NGO=true` flow (blocked → rejected still blocked → verified allowed). **86 passed** total across Phases 0–8.

### Key Rules Explained Simply
- **Admin-only guard:** a single router-level dependency blocks unauthenticated callers (`401`) and non-admins (`403` for `DONOR` and `NGO`).
- **Real counts only:** dashboard totals come strictly from the in-memory repositories (no fake monthly chart numbers).
- **Verify vs Reject:** `verify` sets `verified=true, status=ACTIVE`; `reject` sets `verified=false, status=REJECTED`. When `REQUIRE_VERIFIED_NGO=true`, both `PENDING_VERIFICATION` and `REJECTED` NGOs are blocked (`403`) from creating requests, accepting matches, and claiming donations.
- **Kept small:** `Suspend / Activate` is intentionally left out and documented in `API_DOCS.md` as a possible later addition. `REQUIRE_VERIFIED_NGO` remains `false` in `.env.example` (set to `true` in `.env` for the final demo).

See [API_DOCS.md](./API_DOCS.md) for full Phase 8 examples, filters, and frontend/DB notes.

## Phase 9 - Finish

### Purpose
Package the finished backend with complete documentation, a Postman test collection, a database data model, a MySQL migration guide, a clean `README.md`, and a regenerated `requirements.txt` so teammates can connect the React frontend, MySQL database, and ML model cleanly.

### Files Created / Updated
- `backend/docs/FoodLoop_API.postman_collection.json` — valid Postman v2.1 collection with **10 folders / 46 requests** covering all **29 endpoints** plus key `401`, `403`, `404`, `409`, and `422` error cases, using collection variables (`base_url`, `donor_token`, `ngo_token`, `admin_token`, `donation_id`, `request_id`, `match_id`, `notification_id`, `ngo_user_id`) and zero real passwords/secrets.
- `backend/docs/API_DOCS.md` — unified complete reference with request/response JSON for all 29 endpoints, frontend auth instructions, mapping tables, and clear notes on extra endpoints beyond the original task list.
- `backend/docs/DATA_MODEL.md` — table-based entity, field, enum, and relationship spec for the MySQL teammate (no SQL or ORM code).
- `backend/docs/MYSQL_MIGRATION.md` — repository-swap guide explaining transactions for accept/claim, one active `ACCEPTED` match per donation, UTC datetimes, `dedupe_key` uniqueness, and which files change vs stay untouched (no MySQL code).
- `backend/README.md` — setup, run, test, env variable names only, folder structure, short endpoint list, rule-based matching note, and link to `docs/ML_INTEGRATION.md`.
- `backend/requirements.txt` — regenerated cleanly in UTF-8 from `backend/venv` (69 packages, 0 ML packages).
- Final verification: **`pytest -v` → 86 passed in 34.58s**.

All 9 phases (Phases 0–9) of the FoodLoop FastAPI backend are now complete!
