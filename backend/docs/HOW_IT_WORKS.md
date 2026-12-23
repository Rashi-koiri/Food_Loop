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

_Not started yet._

## Phase 2 - User APIs

_Not started yet._

## Phase 3 - Donations

_Not started yet._

## Phase 4 - NGO Requests

_Not started yet._

## Phase 5 - Rule-Based Matching and Match Management

_Not started yet._

## Phase 6 - Donation Tracking

_Not started yet._

## Phase 7 - Notifications

_Not started yet._

## Phase 8 - Admin

_Not started yet._

## Phase 9 - Finish

_Not started yet._
