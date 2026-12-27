# MySQL Migration Guide

This guide explains how to swap FoodLoop's temporary **in-memory repositories** for **MySQL repositories** **without rewriting routers, schemas, or business logic services**.

> **Status:** No MySQL code, SQL scripts, or ORM models are implemented in `backend/` yet. All services depend only on the abstract repository interfaces under `backend/app/repositories/`.

---

## 1. Architecture Pattern

Every data store implements the generic `BaseRepository` interface in `backend/app/repositories/base.py`:

- `get_by_id(item_id)`
- `list_all()`
- `create(item)`
- `update(item_id, item)`
- `delete(item_id)`
- `clear()` *(keep for test isolation or replace with test DB rollback/truncate)*

Plus entity-specific interface methods that each MySQL repository must implement:

| Interface File | Abstract Class to Subclass | Extra Methods Required Beyond `BaseRepository` |
|---|---|---|
| `app/repositories/user_repository.py` | `UserRepository` | `get_by_email(email)` *(case-insensitive)* |
| `app/repositories/donation_repository.py` | `DonationRepository` | *(standard CRUD only)* |
| `app/repositories/request_repository.py` | `RequestRepository` | *(standard CRUD only)* |
| `app/repositories/match_repository.py` | `MatchRepository` | `find_by_pair(donation_id, request_id)`, `list_by_donation(donation_id)`, `list_by_ngo(ngo_id)`, `list_by_donor(donor_id)` |
| `app/repositories/tracking_repository.py` | `TrackingRepository` | `list_by_match(match_id)` *(ordered oldest → newest)* |
| `app/repositories/notification_repository.py` | `NotificationRepository` | `list_by_user(user_id, unread_only=False)` *(newest → oldest)*, `exists_by_dedupe_key(dedupe_key)`, `mark_all_read_for_user(user_id)` |

---

## 2. Step-by-Step Swap Plan

1. **Align the database schema** with `backend/docs/DATA_MODEL.md` (add `requests`, `matches`, `tracking_history`, `notifications`; update `donations` columns/enums; agree on joining `users` + `ngo_profiles`).
2. **Add MySQL driver & settings** (only after team approval):
   - Add database URL/connection settings (`DATABASE_URL` or host/port/user/password/db name) to `app/core/config.py` and `.env.example` (never hardcode secrets or commit `.env`).
   - Create a DB session/connection helper module (e.g. `app/core/database.py`).
3. **Implement the 6 MySQL repository classes** (e.g. `MySQLUserRepository`, `MySQLDonationRepository`, `MySQLRequestRepository`, `MySQLMatchRepository`, `MySQLTrackingRepository`, `MySQLNotificationRepository`) returning the exact Pydantic `*InDB` models (`UserInDB`, `DonationInDB`, `NgoRequestInDB`, `MatchInDB`, `TrackingHistoryEntry`, `NotificationInDB`).
4. **Update dependency injection** in `backend/app/core/dependencies.py`:
   - Swap the 6 `get_*_repository()` providers to return the MySQL repository instances instead of `_user_repository`, `_donation_repository`, etc.
5. **Update startup lifespan** in `backend/app/main.py`:
   - Seed the initial `ADMIN` only if not already present (already idempotent via `get_by_email`).
   - Keep `SEED_SAMPLE_DATA=false` in production / tests.
6. **Keep automated tests fast & isolated:**
   - Unit tests continue overriding `get_*_repository` with `InMemory*Repository`.
   - Add a separate integration test suite running against a dedicated temporary test MySQL database (never production data).

---

## 3. Critical Things to Watch Out For

### 3.1 Transactions for Accept & Claim (No Double-Booking)
- In memory, `MatchingService` uses a process-local `threading.RLock()` (`_match_accept_lock` in `app/core/dependencies.py`).
- **A Python lock does NOT protect multiple server workers or processes!**
- In MySQL, wrap `accept_match`, `claim_donation`, and `TrackingService.update_status` in a **database transaction** with row-level locking on the donation row before checking its status, updating the donation/match/request, rejecting competing `PENDING` matches, and appending the initial `tracking_history` entry.
- Commit all changes together or roll back everything on conflict (`409`).

### 3.2 Unique Active `ACCEPTED` Match per Donation
- The current `database/foodloop_db.sql` has a unique constraint on `claims.donation_id`, which allows **only one row ever** per donation.
- FoodLoop needs to store multiple historical rows per donation (`PENDING`, `REJECTED`, `CANCELLED`, `EXPIRED`) — for example, when NGO A rejects or cancels at `ACCEPTED` and NGO B takes the donation.
- **Required change:** drop the blanket uniqueness on `donation_id`, and instead enforce **at most one active `ACCEPTED` match per donation** (e.g., via transaction locking + conditional uniqueness strategy supported by your MySQL version).
- Also enforce no duplicate `PENDING` match for the same `(donation_id, request_id)` pair so repeated `GET /api/matches/recommended` calls update rather than insert duplicates.

### 3.3 UTC Datetimes Everywhere
- Every API field (`prepared_at`, `pickup_deadline`, `needed_by`, `created_at`, `updated_at`, `timestamp`) is normalized to **UTC** before saving and serialized with a trailing **`Z`**.
- Configure the MySQL session/pool timezone to **UTC (`+00:00`)** so stored timestamps never silently shift to the host machine's local timezone.
- Remember that MySQL may return timezone-naive datetime objects — attach UTC (`timezone.utc`) when mapping rows back into Pydantic `*InDB` models.

### 3.4 Internal `dedupe_key` Uniqueness on `notifications`
- Put a **unique index** on `notifications.dedupe_key` (MySQL allows multiple `NULL` values under a unique index, so regular event notifications without a `dedupe_key` are unaffected).
- Catch duplicate-key errors gracefully on concurrent `GET /api/notifications` fetches so `DEADLINE_NEAR` never crashes or duplicates.

### 3.5 Security & Password Hashing
- Never log `DATABASE_URL`, DB passwords, or `password_hash`.
- Store Argon2 hashes in `users.password_hash` and always map public responses through `to_user_response()` so `password_hash` is stripped.
- Keep `REQUIRE_VERIFIED_NGO=true` in `.env` for final demos and production once admin verification is enabled.

### 3.6 `users` + `ngo_profiles` Join
- `UserRepository.get_by_id`, `get_by_email`, and `list_all` must join `ngo_profiles` (left join) for `NGO` rows to populate `organization_name`, `organization_address`, `registration_number`, `latitude`, `longitude`, `verified`, and `status`.
- On `PATCH /api/admin/users/{id}/verify`, update `ngo_profiles.verification_status` (`verified` or `rejected`) and optionally populate `verified_by` and `verified_at`.

### 3.7 JSON & Decimal Fields
- MySQL returns `DECIMAL` columns as Python `Decimal` — cast cleanly to `float` when building Pydantic models.
- Store `matches.reasons` and `matches.ml_probabilities` as JSON columns (deserialize back to `list[str]` and `dict[str, float] | None`).

### 3.8 Performance Note on `list_all()`
- Services currently call `list_all()` and filter in Python because data is in memory.
- Once MySQL is live and datasets grow, you can add optional indexed query methods on the repository interfaces (for example, `list_by_status`, `find_nearby`, or paginated admin queries) **without changing any API response shape**.

---

## 4. Which Files Change vs Stay Untouched

| Files That Change | Files That Stay Untouched |
|---|---|
| `app/core/config.py` (add DB settings) | All routers under `app/routers/` |
| `app/core/database.py` *(new — DB pool/session)* | All Pydantic schemas under `app/schemas/` |
| `app/repositories/mysql_*.py` *(new — 6 repositories)* | `app/services/prediction_service.py` |
| `app/core/dependencies.py` (wire MySQL repos) | `app/services/user_service.py` |
| `app/services/matching_service.py` *(only to replace `RLock` with DB transaction scope)* | `app/services/auth_service.py` |
| `app/services/tracking_service.py` *(only to wrap updates in DB transaction scope)* | `app/services/donation_service.py`, `request_service.py`, `notification_service.py`, `admin_service.py` |
| `backend/.env.example` & `backend/requirements.txt` *(add DB driver once approved)* | Existing unit tests under `tests/` (keep overriding with in-memory repos) |
