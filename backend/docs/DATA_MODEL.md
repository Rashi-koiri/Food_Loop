# FoodLoop Backend Data Model

This document describes every entity, field, enum, constraint, and relationship expected by the FoodLoop FastAPI backend — written for the **MySQL teammate**.

> **Note:** All timestamps are stored and returned in **UTC** (ISO-8601 ending in `Z`). Naive input datetimes are treated as IST (`UTC+5:30`) before conversion to UTC. No SQL statements or ORM models are included here.

---

## 1. Entities Overview & Relationships

| Parent Entity | Child Entity | Relationship | Foreign Key Field | Notes |
|---|---|---|---|---|
| `users` | `donations` | 1 : many | `donations.donor_id` → `users.id` | Every donation belongs to one `DONOR` user |
| `users` | `requests` | 1 : many | `requests.ngo_id` → `users.id` | Every food-need request belongs to one `NGO` user |
| `donations` | `matches` | 1 : many | `matches.donation_id` → `donations.id` | Multiple `PENDING`/`REJECTED`/`EXPIRED` matches allowed; **at most one active `ACCEPTED` match per donation** |
| `requests` | `matches` | 1 : many (optional) | `matches.request_id` → `requests.id` | Nullable (`null` for direct claims via `POST /api/matches/claim/{donation_id}`) |
| `users` | `matches` | 1 : many | `matches.ngo_id` → `users.id` and `matches.donor_id` → `users.id` | Both participants stored for fast lookup and ownership checks |
| `matches` | `tracking_history` | 1 : many | `tracking_history.match_id` → `matches.id` | Chronological audit log of every status transition |
| `users` | `tracking_history` | 1 : many | `tracking_history.changed_by_id` → `users.id` | User who performed the transition |
| `users` | `notifications` | 1 : many | `notifications.user_id` → `users.id` | Recipient of the alert (own-only access) |
| `donations` / `matches` / `requests` | `notifications` | 1 : many (optional) | `donation_id`, `match_id`, `request_id` | Nullable reference IDs linking alerts to related records |

---

## 2. Shared Enums

| Enum Name | Allowed Values | Notes |
|---|---|---|
| `UserRole` | `DONOR`, `NGO`, `ADMIN` | Case-insensitive on input; stored & returned uppercase. `ADMIN` blocked on self-registration |
| `UserStatus` | `ACTIVE`, `PENDING_VERIFICATION`, `REJECTED` | `DONOR`/`ADMIN` start `ACTIVE`; `NGO` starts `PENDING_VERIFICATION` |
| `FoodCategory` | `COOKED_MEALS`, `PRODUCE`, `BAKERY`, `DAIRY`, `PACKAGED`, `OTHER` | Matches ML CSV category values (lowercase in ML) |
| `FoodType` | `VEG`, `NON_VEG` | Accepts `"non-veg"` alias on input |
| `DonationUnit` | `kg`, `meals`, `packets`, `boxes`, `liters` | Accepts `"litres"` alias → `"liters"`; `"crates"` removed |
| `DonationStatus` | `LISTED`, `MATCHED`, `ACCEPTED`, `PICKED_UP`, `IN_TRANSIT`, `DELIVERED`, `COMPLETED`, `CANCELLED`, `REJECTED`, `EXPIRED` | `EXPIRED` is computed when `LISTED` is past `pickup_deadline` |
| `UrgencyLevel` | `HIGH`, `MEDIUM`, `LOW` | **Rule-based** from hours left before `pickup_deadline` (NOT ML) |
| `RequestStatus` | `OPEN`, `MATCHED`, `FULFILLED`, `CANCELLED`, `EXPIRED` | `EXPIRED` is computed when `OPEN` is past `needed_by` |
| `MatchStatus` | `PENDING`, `ACCEPTED`, `REJECTED`, `CANCELLED`, `EXPIRED` | Stays `ACCEPTED` during delivery tracking; changes to `CANCELLED` only on cancel |
| `TrackingStatus` | `ACCEPTED`, `PICKED_UP`, `IN_TRANSIT`, `DELIVERED`, `COMPLETED`, `CANCELLED` | Single transitions table controls allowed moves & roles |
| `NotificationType` | `MATCH_FOUND`, `MATCH_ACCEPTED`, `MATCH_REJECTED`, `STATUS_CHANGED`, `DONATION_CANCELLED`, `REQUEST_CANCELLED`, `DEADLINE_NEAR` | Internal `dedupe_key` prevents duplicate `DEADLINE_NEAR` alerts |

---

## 3. Entity Field Specifications

### 3.1 `users`
ID format in current API: `usr-<hex12>`.

| Field | Type | Required / Nullable | Constraints / Rules | Exposed by API? |
|---|---|---|---|---|
| `id` | string | Required (PK) | Unique identifier | Yes |
| `name` | string (2–120) | Required | Trimmed | Yes |
| `email` | string (email) | Required | Unique, stored lowercase; non-editable on `PUT /api/users/me` | Yes |
| `password_hash` | string | Required | Argon2 hash (never plaintext) | **Never** |
| `phone` | string (10–15 digits) | Required | Trimmed | Yes |
| `role` | `UserRole` | Required | Non-editable after registration | Yes |
| `organization_name` | string (max 160) | Required if `NGO`, optional otherwise | Cannot be cleared by `NGO` | Yes |
| `organization_address` | string (max 300) | Nullable | Optional office address | Yes |
| `registration_number` | string (max 80) | Nullable | Optional NGO registration ID | Yes |
| `address` | string (6–300) | Required | Primary address | Yes |
| `latitude` | decimal / float | Nullable | Range `-90.0` to `90.0` | Yes |
| `longitude` | decimal / float | Nullable | Range `-180.0` to `180.0` | Yes |
| `verified` | boolean | Required | `true` for `DONOR`/`ADMIN`; `false` for `NGO` until admin verifies | Yes |
| `status` | `UserStatus` | Required | Updated by `PATCH /api/admin/users/{id}/verify` | Yes |
| `created_at` | datetime (UTC) | Required | Non-editable | Yes |

> **Future MySQL optional fields:** `ngo_profiles.verified_by` and `ngo_profiles.verified_at` (already in `database/foodloop_db.sql`) can record which admin verified/rejected an NGO and when. `users.is_active` (for `Suspend / Activate`) is not exposed by the API yet.

---

### 3.2 `donations`
ID format in current API: `don-<hex10>`.

| Field | Type | Required / Nullable | Constraints / Rules | Exposed by API? |
|---|---|---|---|---|
| `id` | string | Required (PK) | Unique identifier | Yes |
| `donor_id` | string | Required (FK → `users.id`) | Owner `DONOR` account | Yes |
| `donor_name` | string | Required | Snapshot of `organization_name` or `name` (or join `users` in MySQL) | Yes |
| `food_name` | string (2–180) | Required | Equivalent to SQL `donations.title` | Yes |
| `food_category` | `FoodCategory` | Required | Case-insensitive input normalized uppercase | Yes |
| `description` | string (10–2000) | Required | Listing details | Yes |
| `quantity` | float / decimal | Required | Must be `> 0` | Yes |
| `unit` | `DonationUnit` | Required | `litres` → `liters`; `crates` rejected | Yes |
| `food_type` | `FoodType` | Required | `VEG` or `NON_VEG` | Yes |
| `prepared_at` | datetime (UTC) | Required | Naive input treated as IST (`UTC+5:30`) | Yes |
| `pickup_deadline` | datetime (UTC) | Required | Must be after `prepared_at` and in the future on create; maps to SQL `expiry_time` | Yes |
| `storage_conditions` | string (max 200) | Nullable | Optional handling note | Yes |
| `allergens` | string (max 300) | Nullable | Optional allergen note | Yes |
| `special_instructions` | string (max 500) | Nullable | Optional pickup instructions | Yes |
| `available_pickup_window` | string (max 120) | Nullable | Human-readable window label | Yes |
| `pickup_address` | string (6–300) | Required | Pickup street address | Yes |
| `area` | string (max 120) | Nullable | Neighborhood / zone label | Yes |
| `latitude` | decimal / float | Required | Range `-90.0` to `90.0`; maps to SQL `lat` | Yes |
| `longitude` | decimal / float | Required | Range `-180.0` to `180.0`; maps to SQL `lng` | Yes |
| `image_url` | string (max 500) | Nullable | `http://` or `https://` only; base64 `data:` URLs rejected (`422`) | Yes |
| `contact_person` | string (2–120) | Required | Pickup contact name | Yes |
| `contact_phone` | string (10–15 digits) | Required | Pickup contact phone | Yes |
| `status` | `DonationStatus` | Required | Starts `LISTED`; virtual `EXPIRED` when overdue | Yes |
| `created_at` | datetime (UTC) | Required | Creation timestamp | Yes |
| `updated_at` | datetime (UTC) | Required | Last modified timestamp | Yes |
| `distance_km` | float | Computed (query-time) | Haversine distance when `latitude`+`longitude` passed | Yes (nullable) |
| `urgency_score` | float (0–100) | Computed | **Rule-based** from hours left before `pickup_deadline` (NOT ML) | Yes |
| `urgency_level` | `UrgencyLevel` | Computed | **Rule-based** bucket (`HIGH`/`MEDIUM`/`LOW`, NOT ML) | Yes |

---

### 3.3 `requests` (NGO Food-Need Requests — New Table Needed in MySQL)
ID format in current API: `req-<hex10>`.

| Field | Type | Required / Nullable | Constraints / Rules |
|---|---|---|---|
| `id` | string | Required (PK) | Unique identifier |
| `ngo_id` | string | Required (FK → `users.id`) | Owner `NGO` account |
| `ngo_name` | string | Required | Snapshot of NGO `organization_name` or `name` (or join `users`) |
| `food_category` | `FoodCategory` | Required | Same enum as `donations` |
| `food_type` | `FoodType` | Required | `VEG` or `NON_VEG` |
| `quantity_needed` | float / decimal | Required | Must be `> 0` |
| `unit` | `DonationUnit` | Required | Same enum as `donations` |
| `needed_by` | datetime (UTC) | Required | Must be in the future on create/edit; IST → UTC |
| `notes` | string (max 500) | Nullable | Optional requirements (used for keyword overlap in rule-based matching) |
| `latitude` | decimal / float | Nullable | Falls back to NGO user profile `latitude` if omitted; must be paired with `longitude` |
| `longitude` | decimal / float | Nullable | Falls back to NGO user profile `longitude` if omitted; must be paired with `latitude` |
| `status` | `RequestStatus` | Required | Starts `OPEN`; virtual `EXPIRED` when overdue |
| `created_at` | datetime (UTC) | Required | Creation timestamp |
| `updated_at` | datetime (UTC) | Required | Last modified timestamp |

---

### 3.4 `matches` (Upgrades SQL `claims` — New Table / Columns Needed in MySQL)
ID format in current API: `mat-<hex10>`.

| Field | Type | Required / Nullable | Constraints / Rules |
|---|---|---|---|
| `id` | string | Required (PK) | Unique identifier |
| `donation_id` | string | Required (FK → `donations.id`) | Non-unique overall so rejected/expired history can be kept; **only one `ACCEPTED` match allowed per donation at a time** |
| `request_id` | string | Nullable (FK → `requests.id`) | `null` for direct claims; unique pair `(donation_id, request_id)` when `PENDING` so recommended refreshes update rather than duplicate |
| `ngo_id` | string | Required (FK → `users.id`) | Matched/claiming NGO |
| `donor_id` | string | Required (FK → `users.id`) | Donation owner |
| `rule_score` | float (0–100) | Required | Deterministic **rule-based** score (NOT ML) |
| `ml_urgency` | string | Nullable | `"high"`, `"medium"`, or `"low"` when `PredictionService` is active; `null` otherwise |
| `ml_probability` | float (0–1) | Nullable | Confidence for predicted label; `null` when unavailable |
| `ml_probabilities` | JSON / map | Nullable | Full class probability dict; `null` when unavailable |
| `ml_available` | boolean | Required | `false` while placeholder returns "not available yet" |
| `final_score` | float (0–100) | Required | `0.75 * rule_score + 0.25 * ML_URGENCY_POINTS` when ML available; equals `rule_score` otherwise |
| `reasons` | JSON / list of strings | Required | Transparent explanation lines labelling `"Rule-based: ..."` vs `"ML-predicted urgency: ..."` |
| `distance_km` | float | Nullable | Haversine distance; `null` when NGO coordinates are missing |
| `status` | `MatchStatus` | Required | Starts `PENDING` (or `ACCEPTED` on direct claim) |
| `created_at` | datetime (UTC) | Required | Creation timestamp |
| `updated_at` | datetime (UTC) | Required | Last modified timestamp |

---

### 3.5 `tracking_history` (New Table Needed in MySQL)
ID format in current API: `trk-<hex10>`. Replaces the flat timestamp columns (`claimed_at`, `pickup_scheduled_at`, `in_transit_at`, `completed_at`) on `claims`.

| Field | Type | Required / Nullable | Constraints / Rules |
|---|---|---|---|
| `id` | string | Required (PK) | Unique identifier |
| `match_id` | string | Required (FK → `matches.id`) | Match being tracked |
| `from_status` | `TrackingStatus` | Nullable | `null` for the initial `ACCEPTED` entry |
| `to_status` | `TrackingStatus` | Required | New delivery status |
| `changed_by_id` | string | Required (FK → `users.id`) | User who performed the transition |
| `changed_by_role` | `UserRole` | Required | `DONOR`, `NGO`, or `ADMIN` |
| `changed_by_name` | string | Required | Snapshot of actor's `organization_name` or `name` |
| `note` | string (max 500) | Nullable | Optional status note |
| `timestamp` | datetime (UTC) | Required | Ordered oldest → newest per `match_id` |

---

### 3.6 `notifications` (New Table Needed in MySQL)
ID format in current API: `ntf-<hex10>`.

| Field | Type | Required / Nullable | Constraints / Rules | Exposed by API? |
|---|---|---|---|---|
| `id` | string | Required (PK) | Unique identifier | Yes |
| `user_id` | string | Required (FK → `users.id`) | Recipient user (own-only access) | Yes |
| `type` | `NotificationType` | Required | Event category | Yes |
| `title` | string | Required | Short heading | Yes |
| `message` | string | Required | Must **never** contain passwords, secrets, phone numbers, or emails | Yes |
| `donation_id` | string | Nullable (FK → `donations.id`) | Related donation | Yes |
| `match_id` | string | Nullable (FK → `matches.id`) | Related match | Yes |
| `request_id` | string | Nullable (FK → `requests.id`) | Related request | Yes |
| `is_read` | boolean | Required | Default `false` | Yes |
| `dedupe_key` | string | Nullable | **Unique** when non-null (e.g. `deadline_near:{donation_id}:{user_id}`) | **Never** |
| `created_at` | datetime (UTC) | Required | Ordered newest → oldest | Yes |

---

## 4. Alignment Notes vs Current `database/foodloop_db.sql`

- **`users` & `ngo_profiles`:** current SQL splits NGO fields into `ngo_profiles`. The API returns one flat user object; the MySQL repository can join `users` + `ngo_profiles` behind `UserRepository`.
- **Verification mapping:** `ngo_profiles.verification_status` maps directly to API `(verified, status)`:
  - `pending` → `verified: false, status: PENDING_VERIFICATION`
  - `verified` → `verified: true, status: ACTIVE`
  - `rejected` → `verified: false, status: REJECTED`
- **`donations`:** missing columns (`food_type`, `prepared_at`, `storage_conditions`, `allergens`, `special_instructions`, `available_pickup_window`, `area`, `contact_person`, `contact_phone`); renamed fields (`title` → `food_name`, `expiry_time` → `pickup_deadline`, `lat`/`lng` → `latitude`/`longitude`); unit `crates` → `boxes`; expanded status enum.
- **Missing tables:** `requests`, `matches` (replacing `claims`), `tracking_history`, and `notifications`.
