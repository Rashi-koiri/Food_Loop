# FoodLoop Backend API Documentation

> **Complete API reference** — covers all **29 endpoints** across **Phases 0–8**. See [FoodLoop_API.postman_collection.json](./FoodLoop_API.postman_collection.json) for a ready-to-import Postman v2.1 collection, [DATA_MODEL.md](./DATA_MODEL.md) for entity definitions, and [MYSQL_MIGRATION.md](./MYSQL_MIGRATION.md) for database migration steps.

> **Extra endpoints beyond the original task list:** `PUT /api/requests/{request_id}`, `PATCH /api/requests/{request_id}/cancel`, `POST /api/matches/claim/{donation_id}`, `PATCH /api/notifications/read-all`, `GET /api/admin/users`, `PATCH /api/admin/users/{user_id}/verify`, `GET /api/admin/donations`, and `GET /api/admin/matches`. Each is labeled clearly below.

## Base URL
- Local development: `http://127.0.0.1:8000`
- Interactive Swagger docs: `http://127.0.0.1:8000/docs`

---

## Standard Response Format

Every endpoint returns JSON in one of these two shapes:

**Success:**
```json
{
  "success": true,
  "message": "...",
  "data": { }
}
```

**Error:**
```json
{
  "success": false,
  "message": "...",
  "errors": [ ]
}
```

Validation errors (`422`) return readable field-level objects inside `errors`:
```json
{
  "success": false,
  "message": "Validation failed. Please check the submitted fields.",
  "errors": [
    {
      "field": "password",
      "message": "String should have at least 8 characters"
    }
  ]
}
```

---

## Authentication Guide (Bearer JWT)

1. Register (`POST /api/auth/register`) or log in (`POST /api/auth/login`).
2. Read `data.access_token` from the login response.
3. Send it on every protected request in the HTTP header:
   ```http
   Authorization: Bearer <access_token>
   ```
4. **In Swagger UI (`/docs`):** click the **Authorize** button at the top right, paste only the `<access_token>` value (without the word `Bearer`), and click **Authorize**.
5. Token expiry is controlled by `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` in `backend/.env`.
6. Roles are stored and returned as uppercase: `DONOR`, `NGO`, `ADMIN`. Input roles on register are case-insensitive (`donor` or `DONOR`).

---

## Endpoints

### `GET /api/health`
Public health check.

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

---

### `POST /api/auth/register`
Creates a new `DONOR` or `NGO` account. **`ADMIN` accounts can never be created through this endpoint.**

- **Rules:**
  - `role`: `DONOR` or `NGO` (case-insensitive)
  - `email`: valid, unique (case-insensitive)
  - `password`: minimum **8** characters
  - `organization_name`: **required** if `role` is `NGO`, optional for `DONOR`
  - `organization_address`, `registration_number`: optional
  - `latitude`: optional (`-90` to `90`)
  - `longitude`: optional (`-180` to `180`)
  - `verified`: `true` for `DONOR`, **`false` for `NGO`** until an `ADMIN` verifies it
  - `status`: `"ACTIVE"` for `DONOR`, `"PENDING_VERIFICATION"` for `NGO`
  - Passwords are hashed with Argon2 and never stored or returned in plain text.

**Request Body (NGO example):**
```json
{
  "name": "Rohan Sen",
  "email": "rohan@ngo.example.com",
  "password": "StrongPassword123",
  "role": "ngo",
  "phone": "+91 98201 11223",
  "address": "18 Gariahat Road, Kolkata 700019",
  "organization_name": "Asha Annadaan Foundation",
  "organization_address": "18 Gariahat Road, Ballygunge, Kolkata",
  "registration_number": "NGO-WB-2021-4892",
  "latitude": 22.528,
  "longitude": 88.3659
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Account created successfully",
  "data": {
    "id": "usr-a1b2c3d4e5f6",
    "name": "Rohan Sen",
    "email": "rohan@ngo.example.com",
    "phone": "+91 98201 11223",
    "role": "NGO",
    "organization_name": "Asha Annadaan Foundation",
    "organization_address": "18 Gariahat Road, Ballygunge, Kolkata",
    "registration_number": "NGO-WB-2021-4892",
    "address": "18 Gariahat Road, Kolkata 700019",
    "latitude": 22.528,
    "longitude": 88.3659,
    "verified": false,
    "status": "PENDING_VERIFICATION",
    "created_at": "2026-12-24T02:10:00.123456Z"
  }
}
```

**Duplicate Email Error (`409 Conflict`):**
```json
{
  "success": false,
  "message": "An account with this email already exists.",
  "errors": [
    {
      "field": "email",
      "message": "Email is already registered."
    }
  ]
}
```

**Blocked `ADMIN` Role Error (`422 Unprocessable Entity`):**
```json
{
  "success": false,
  "message": "Validation failed. Please check the submitted fields.",
  "errors": [
    {
      "field": "role",
      "message": "ADMIN accounts cannot be created through self-registration."
    }
  ]
}
```

---

### `POST /api/auth/login`
Authenticates an existing user and returns a JWT access token plus the user profile. No minimum password length rule is applied on login.

**Request Body:**
```json
{
  "email": "rohan@ngo.example.com",
  "password": "StrongPassword123"
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "access_token": "eyJhbGciOiJIUzI1NiIs...",
    "token_type": "bearer",
    "user": {
      "id": "usr-a1b2c3d4e5f6",
      "name": "Rohan Sen",
      "email": "rohan@ngo.example.com",
      "phone": "+91 98201 11223",
      "role": "NGO",
      "organization_name": "Asha Annadaan Foundation",
      "organization_address": "18 Gariahat Road, Ballygunge, Kolkata",
      "registration_number": "NGO-WB-2021-4892",
      "address": "18 Gariahat Road, Kolkata 700019",
      "latitude": 22.528,
      "longitude": 88.3659,
      "verified": false,
      "status": "PENDING_VERIFICATION",
      "created_at": "2026-12-24T02:10:00.123456Z"
    }
  }
}
```

**Wrong Email / Password Error (`401 Unauthorized`):**
```json
{
  "success": false,
  "message": "Invalid email or password.",
  "errors": [
    "Invalid email or password."
  ]
}
```

---

### `GET /api/auth/me` (Protected)
Returns the currently authenticated user. Useful for verifying tokens in Swagger `/docs` or restoring a session on page reload.

**Header:**
```http
Authorization: Bearer <access_token>
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Authenticated user retrieved successfully",
  "data": {
    "id": "usr-a1b2c3d4e5f6",
    "name": "Rohan Sen",
    "email": "rohan@ngo.example.com",
    "phone": "+91 98201 11223",
    "role": "NGO",
    "organization_name": "Asha Annadaan Foundation",
    "organization_address": "18 Gariahat Road, Ballygunge, Kolkata",
    "registration_number": "NGO-WB-2021-4892",
    "address": "18 Gariahat Road, Kolkata 700019",
    "latitude": 22.528,
    "longitude": 88.3659,
    "verified": false,
    "status": "PENDING_VERIFICATION",
    "created_at": "2026-12-24T02:10:00.123456Z"
  }
}
```

**Missing / Invalid / Expired Token (`401 Unauthorized`):**
```json
{
  "success": false,
  "message": "Token has expired. Please log in again.",
  "errors": [
    "Token has expired. Please log in again."
  ]
}
```

---

### `GET /api/users/me` (Protected)
Returns the currently logged-in user's profile. Uses the same `UserResponse` shape as Phase 1 (never returns passwords or hashes).

**Header:**
```http
Authorization: Bearer <access_token>
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "id": "usr-a1b2c3d4e5f6",
    "name": "Rohan Sen",
    "email": "rohan@ngo.example.com",
    "phone": "+91 98201 11223",
    "role": "NGO",
    "organization_name": "Asha Annadaan Foundation",
    "organization_address": "18 Gariahat Road, Ballygunge, Kolkata",
    "registration_number": "NGO-WB-2021-4892",
    "address": "18 Gariahat Road, Kolkata 700019",
    "latitude": 22.528,
    "longitude": 88.3659,
    "verified": false,
    "status": "PENDING_VERIFICATION",
    "created_at": "2026-12-24T02:10:00.123456Z"
  }
}
```

---

### `PUT /api/users/me` (Protected)
Updates editable fields on the currently logged-in user's profile. All editable fields are **optional** so partial updates work cleanly.

- **Editable fields (8):**
  - `name` (min 2, max 120; cannot be `null`)
  - `phone` (10–15 digits; cannot be `null`)
  - `address` (min 6, max 300; cannot be `null`)
  - `organization_name` (max 160; nullable for `DONOR`, **cannot be empty/`null` for `NGO`**)
  - `organization_address` (max 300; nullable)
  - `registration_number` (max 80; nullable)
  - `latitude` (`-90` to `90`; nullable)
  - `longitude` (`-180` to `180`; nullable)
- **Email rule:**
  - If `email` is included and matches the current user's email (case-insensitive), it is **ignored**.
  - If `email` is included and is different (or `null`), returns **`422`** with message `"Email cannot be changed"`.
- **Forbidden fields (`422` naming the field):**
  - `id`, `role`, `verified`, `status`, `created_at`, `password`, `password_hash`, and any unknown field (including `city` and `area`, which are kept out of Phase 2).

**Request Body (partial update example):**
```json
{
  "name": "Rohan S.",
  "phone": "+91 98201 99999",
  "registration_number": "NGO-WB-2021-4892",
  "latitude": 22.53,
  "longitude": 88.367
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "id": "usr-a1b2c3d4e5f6",
    "name": "Rohan S.",
    "email": "rohan@ngo.example.com",
    "phone": "+91 98201 99999",
    "role": "NGO",
    "organization_name": "Asha Annadaan Foundation",
    "organization_address": "18 Gariahat Road, Ballygunge, Kolkata",
    "registration_number": "NGO-WB-2021-4892",
    "address": "18 Gariahat Road, Kolkata 700019",
    "latitude": 22.53,
    "longitude": 88.367,
    "verified": false,
    "status": "PENDING_VERIFICATION",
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

**Forbidden Field Error (`422 Unprocessable Entity`):**
```json
{
  "success": false,
  "message": "Validation failed. Please check the submitted fields.",
  "errors": [
    {
      "field": "role",
      "message": "Extra inputs are not permitted"
    }
  ]
}
```

---

### `POST /api/donations` (Protected — `DONOR` only)
Creates a new surplus food donation listing with status `LISTED`.

- **Timezone rule:** Naive datetimes (no offset/`Z`, e.g. `"2026-12-25T18:30:00"`) are treated as **IST (UTC+5:30)** and converted to UTC. Datetimes with an offset or `Z` are converted to UTC. All stored and returned timestamps are UTC ISO-8601 strings ending in `Z`.
- **Image rule:** `image_url` accepts an optional `http://` or `https://` URL (max `500` chars). Base64 `data:image/...` strings are rejected with `422`.
- **Enums:**
  - `food_category` (case-insensitive input, stored uppercase): `COOKED_MEALS`, `PRODUCE`, `BAKERY`, `DAIRY`, `PACKAGED`, `OTHER`
  - `food_type` (case-insensitive, accepts `"non-veg"`): `VEG`, `NON_VEG`
  - `unit` (case-insensitive, accepts `"litres"` as alias for `"liters"`; `"crates"` dropped): `kg`, `meals`, `packets`, `boxes`, `liters`
- **Urgency (RULE-BASED, NOT ML):** `urgency_score` (`0–100`) and `urgency_level` (`HIGH` / `MEDIUM` / `LOW`) are calculated strictly from hours left before `pickup_deadline`.
- **Validation:** `quantity > 0`, `pickup_deadline` must be in the future and after `prepared_at`.

**Request Body:**
```json
{
  "food_name": "Steamed Rice & Mixed Vegetable Curry",
  "food_category": "cooked_meals",
  "description": "Afternoon buffet surplus packed safely in clean insulated steel containers.",
  "quantity": 28,
  "unit": "kg",
  "food_type": "veg",
  "prepared_at": "2026-12-25T12:00:00",
  "pickup_deadline": "2026-12-25T18:30:00",
  "storage_conditions": "Hot / Insulated Container",
  "allergens": "Dairy (paneer)",
  "special_instructions": "Bring thermal crates.",
  "available_pickup_window": "Today 6:00 PM - 8:30 PM",
  "pickup_address": "24 Park Street, Park Circus, Kolkata 700016",
  "area": "Park Street, Kolkata",
  "latitude": 22.5535,
  "longitude": 88.3523,
  "image_url": "https://example.com/rice-curry.jpg",
  "contact_person": "Ananya Chatterjee",
  "contact_phone": "+91 98765 43210"
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Donation created successfully",
  "data": {
    "id": "don-a1b2c3d4e5",
    "donor_id": "usr-a1b2c3d4e5f6",
    "donor_name": "Saffron Courtyard Kitchen",
    "food_name": "Steamed Rice & Mixed Vegetable Curry",
    "food_category": "COOKED_MEALS",
    "description": "Afternoon buffet surplus packed safely in clean insulated steel containers.",
    "quantity": 28.0,
    "unit": "kg",
    "food_type": "VEG",
    "prepared_at": "2026-12-25T06:30:00Z",
    "pickup_deadline": "2026-12-25T13:00:00Z",
    "storage_conditions": "Hot / Insulated Container",
    "allergens": "Dairy (paneer)",
    "special_instructions": "Bring thermal crates.",
    "available_pickup_window": "Today 6:00 PM - 8:30 PM",
    "pickup_address": "24 Park Street, Park Circus, Kolkata 700016",
    "area": "Park Street, Kolkata",
    "latitude": 22.5535,
    "longitude": 88.3523,
    "image_url": "https://example.com/rice-curry.jpg",
    "contact_person": "Ananya Chatterjee",
    "contact_phone": "+91 98765 43210",
    "status": "LISTED",
    "urgency_score": 85,
    "urgency_level": "HIGH",
    "distance_km": null,
    "created_at": "2026-12-25T02:05:00.123456Z",
    "updated_at": "2026-12-25T02:05:00.123456Z"
  }
}
```

---

### `GET /api/donations` (Public)
Lists and filters donations. Any `LISTED` donation whose `pickup_deadline` has passed is returned as `status: "EXPIRED"`.

**Optional Query Parameters:**
- `category` — `COOKED_MEALS`, `PRODUCE`, `BAKERY`, `DAIRY`, `PACKAGED`, `OTHER`
- `status` — `LISTED`, `MATCHED`, `ACCEPTED`, `PICKED_UP`, `IN_TRANSIT`, `DELIVERED`, `COMPLETED`, `CANCELLED`, `REJECTED`, `EXPIRED`
- `food_type` — `VEG`, `NON_VEG` (accepts `non-veg`)
- `min_quantity` — minimum `quantity` (`>= 0`)
- `latitude` + `longitude` + `radius_km` — Haversine distance filter in km (must pass both `latitude` and `longitude` together; returns `distance_km` and sorts nearest-first)
- `search` — keyword match across `food_name`, `description`, `donor_name`, `area`, `pickup_address`
- `deadline_hours` — only `LISTED` donations expiring within this many hours

**Example:** `GET /api/donations?latitude=22.5535&longitude=88.3523&radius_km=6&status=LISTED`

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Donations retrieved successfully",
  "data": [
    {
      "id": "don-a1b2c3d4e5",
      "donor_id": "usr-a1b2c3d4e5f6",
      "donor_name": "Saffron Courtyard Kitchen",
      "food_name": "Steamed Rice & Dal Tadka",
      "food_category": "COOKED_MEALS",
      "description": "Freshly prepared vegetarian meals packed in clean containers",
      "quantity": 30.0,
      "unit": "kg",
      "food_type": "VEG",
      "prepared_at": "2026-12-27T12:30:00Z",
      "pickup_deadline": "2026-12-28T14:30:00Z",
      "storage_conditions": "Keep warm in insulated containers",
      "allergens": null,
      "special_instructions": "Use rear kitchen gate",
      "available_pickup_window": "6:30 PM - 8:00 PM",
      "pickup_address": "24 Park Street, Kolkata 700016",
      "area": "Park Street",
      "latitude": 22.5535,
      "longitude": 88.3523,
      "image_url": null,
      "contact_person": "Kitchen Manager",
      "contact_phone": "+91 90000 00001",
      "status": "LISTED",
      "distance_km": 0.0,
      "urgency_score": 45.0,
      "urgency_level": "MEDIUM",
      "created_at": "2026-12-27T12:45:00Z",
      "updated_at": "2026-12-27T12:45:00Z"
    }
  ]
}
```

---

### `GET /api/donations/{id}` (Public)
Returns one donation by ID (or `404 Not Found`).

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Donation retrieved successfully",
  "data": {
    "id": "don-a1b2c3d4e5",
    "donor_id": "usr-a1b2c3d4e5f6",
    "donor_name": "Saffron Courtyard Kitchen",
    "food_name": "Steamed Rice & Dal Tadka",
    "food_category": "COOKED_MEALS",
    "quantity": 30.0,
    "unit": "kg",
    "food_type": "VEG",
    "status": "LISTED",
    "urgency_score": 45.0,
    "urgency_level": "MEDIUM",
    "pickup_deadline": "2026-12-28T14:30:00Z",
    "created_at": "2026-12-27T12:45:00Z",
    "updated_at": "2026-12-27T12:45:00Z"
  }
}
```

---

### `PUT /api/donations/{id}` (Protected — owner `DONOR` only)
Partial or full update of editable fields.
- Non-owner → `403 Forbidden`
- Blocked once status is past `LISTED` (or `EXPIRED`) → `409 Conflict`
- Re-validates `quantity > 0`, `pickup_deadline > prepared_at`, and `pickup_deadline > now`

**Request Body:**
```json
{
  "quantity": 35,
  "special_instructions": "Call 10 minutes before arrival"
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Donation updated successfully",
  "data": {
    "id": "don-a1b2c3d4e5",
    "quantity": 35.0,
    "special_instructions": "Call 10 minutes before arrival",
    "status": "LISTED",
    "updated_at": "2026-12-27T13:10:00Z"
  }
}
```

---

### `PATCH /api/donations/{id}/cancel` (Protected — owner `DONOR` only)
Sets status to `CANCELLED`.
- Non-owner → `403 Forbidden`
- Blocked once `PICKED_UP`, `IN_TRANSIT`, `DELIVERED`, `COMPLETED`, already `CANCELLED`, or `EXPIRED` → `409 Conflict`

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Donation cancelled successfully",
  "data": {
    "id": "don-a1b2c3d4e5",
    "status": "CANCELLED",
    "updated_at": "2026-12-27T13:15:00Z"
  }
}
```

---

### Phase 3 Sample Data (`SEED_SAMPLE_DATA`)
- Disabled by default (`SEED_SAMPLE_DATA=false` in `backend/.env.example`) so tests always start with an empty store.
- Set `SEED_SAMPLE_DATA=true` in your local `backend/.env` to seed **2 sample `DONOR` accounts** (random unguessable passwords generated at startup, never printed or saved) and **5 Kolkata/Howrah sample donations** with relative future deadlines.

---

### Rule 9 — ML Prediction Placeholder (`app/services/prediction_service.py`)
No trained ML model is integrated yet. `PredictionService` defines the abstract interface (including `predict_urgency(food_category, quantity, hours_until_expiry, distance_km, pickup_hour)` matching `ml/predict.py`'s 5 inputs and `predict_demand(area, category, date_range)`). `PlaceholderPredictionService` raises HTTP `501` and never imports `ml/` or returns fake predictions.

---

## Frontend → API Field-Name Mapping Table

The React frontend currently uses `camelCase` form/profile names; the FastAPI backend uses `snake_case`.

| Frontend Name | Direction | Backend API Name | Notes |
|---|---|---|---|
| `fullName` | Register request | `name` | Renamed in API request |
| `email` | Register / Login / Response | `email` | Same (normalized to lowercase) |
| `password` | Register / Login request | `password` | Min 8 chars on register; no min length on login |
| `role` | Register request | `role` | Frontend sends `'donor'`/`'ngo'`; API accepts case-insensitively and returns `'DONOR'`/`'NGO'`/`'ADMIN'` |
| `phone` | Register / Response | `phone` | Same (10–15 digits) |
| `address` | Register / Response | `address` | Same (min 6 chars) |
| `organizationName` | Register / Response | `organization_name` | Required for `NGO`, optional for `DONOR` |
| `organizationAddress` | Register / Response | `organization_address` | Optional |
| `registrationNumber` | Register / Response | `registration_number` | Optional (previously mapped to `registrationId` in mock user) |
| `registrationId` | Response (mock user) | `registration_number` | Unified field name in backend response |
| *(not on form yet)* | Register / Response | `latitude` | Optional float (`-90` to `90`) |
| *(not on form yet)* | Register / Response | `longitude` | Optional float (`-180` to `180`) |
| `verified` | Response | `verified` | `false` for NGO until admin verifies; `true` for DONOR/ADMIN |
| `status` | Response | `status` | `'ACTIVE'` or `'PENDING_VERIFICATION'` (uppercase) |
| `joinedAt` | Response (mock user) | `created_at` | ISO-8601 UTC timestamp |
| `confirmPassword` | Frontend-only | *(do not send)* | Keep validation on client |
| `acceptTerms` | Frontend-only | *(do not send)* | Keep validation on client |
| `remember` | Frontend-only | *(do not send)* | Optional client preference |

---

## What the Frontend Must Change to Connect

1. **Environment variables (`frontend/.env`):**
   - Set `VITE_API_BASE_URL=http://127.0.0.1:8000`
   - Set `VITE_USE_MOCK_API=false`
2. **Stop double-wrapping responses in `api.js`:**
   - The backend already returns `{ success, message, data }`. Return `payload` directly instead of `createApiResponse(payload)`.
3. **Read structured errors in `api.js`:**
   - Read `payload?.errors` (array of strings or `{ field, message }` objects) alongside `payload?.message`.
4. **Store and send the JWT token:**
   - On `POST /api/auth/login`, save `data.access_token` (not just the user object) and store `data.user`.
   - Attach `Authorization: Bearer <access_token>` to protected API calls inside `apiRequest()`.
   - Clear both token and user on logout (and when receiving `401`).
   - Note: `POST /api/auth/register` returns the user object (not a token), so either redirect to login or call `POST /api/auth/login` right after registration.
5. **Map form fields to `snake_case` before sending:**
   - `fullName` → `name`
   - `organizationName` → `organization_name`
   - `organizationAddress` → `organization_address`
   - `registrationNumber` → `registration_number`
   - Omit `confirmPassword`, `acceptTerms`, and `remember` (or keep them client-side only).
   - Optionally add `latitude` and `longitude` later (already optional on the API).
6. **Handle uppercase roles & statuses:**
   - Backend returns `DONOR`, `NGO`, `ADMIN` (instead of `'donor'`, `'ngo'`, `'admin'`) and `ACTIVE` / `PENDING_VERIFICATION`.
   - Update `getDashboardPathForRole`, `ProtectedRoute`, and UI checks (or normalize `.toLowerCase()` when mapping to UI routes/labels).
7. **Map response user fields if UI expects camelCase:**
   - `organization_name` ↔ `organizationName`, `organization_address` ↔ `organizationAddress`, `registration_number` ↔ `registrationId`, `created_at` ↔ `joinedAt`.
8. **Phase 2 profile/settings page changes (`DonorSettings.jsx` & `NGOSettings.jsx`):**
   - **Make the `email` input read-only/disabled** (users cannot change email; sending a different email returns `422 "Email cannot be changed"`).
   - Map `registrationId` → `registration_number` and `organizationName` → `organization_name` when calling `PUT /api/users/me`.
   - Do **not** send `city`, `area`, `role`, `verified`, `status`, `id`, `created_at`, or password fields in `PUT /api/users/me`.
   - Build `coordinates` (`[latitude, longitude]`) on the frontend from `user.latitude` and `user.longitude` wherever map/dashboard views expect a `[lat, lng]` array (when both values are not `null`).
9. **Phase 3 donation pages (`AddDonation.jsx`, `FoodDiscovery.jsx`, `MapPage.jsx`, `StatusBadge.jsx`):**
   - Map `foodName → food_name`, `category → food_category` (e.g. `'Cooked Meals' → 'COOKED_MEALS'`, `'Sweets & Snacks' → 'OTHER'`), `dietaryType → food_type`, `preparedAt/preparedDate → prepared_at`, `bestBefore → pickup_deadline`, `storageCondition → storage_conditions`, `handlingInstructions → special_instructions`, `availablePickupTime → available_pickup_window`, `coordinates: [lat, lng] → latitude/longitude`, `contactPerson/contactPhone → contact_person/contact_phone`.
   - Convert date/time inputs to ISO-8601 strings ending in `Z` (naive strings are assumed IST `UTC+5:30` by the backend).
   - Send an `http(s)` `image_url` or `null` instead of base64 `imagePreview` (`data:image/...` returns `422`).
   - Update `StatusBadge.jsx` and filter pills to map the API's uppercase statuses using the table below.
   - Do **not** send `"crates"` as a unit (allowed: `kg`, `meals`, `packets`, `boxes`, `liters`; `"litres"` is accepted as an alias for `"liters"`).

---

## Phase 3 Donation Field-Name Mapping Table (Frontend → SQL → ML → API)

| Frontend Field | SQL (`donations`) | ML (`ml/predict.py` / CSV) | Backend API Field |
|---|---|---|---|
| `id` | `id` | — | `id` |
| `donorId` | `donor_id` | — | `donor_id` |
| `donorName` | *(join `users`)* | — | `donor_name` |
| `foodName` | `title` | — | `food_name` |
| `category` (display label) | `food_category` | `food_category` | `food_category` (`COOKED_MEALS`, `PRODUCE`, `BAKERY`, `DAIRY`, `PACKAGED`, `OTHER`) |
| `description` | `description` | — | `description` |
| `quantity` | `quantity` | `quantity` | `quantity` |
| `unit` (`boxes`, `litres`) | `unit` (`crates`, `liters`) | — | `unit` (`kg`, `meals`, `packets`, `boxes`, `liters`; alias `litres` → `liters`) |
| `dietaryType` (`veg`, `non-veg`) | *(missing)* | — | `food_type` (`VEG`, `NON_VEG`) |
| `preparedAt` / `preparedDate` | *(missing)* | — | `prepared_at` (UTC `Z`) |
| `bestBefore` / `bestBeforeDate`+`Time` | `expiry_time` | `hours_until_expiry` *(derived)* | `pickup_deadline` (UTC `Z`) |
| `storageCondition` | *(missing)* | — | `storage_conditions` |
| `allergens` | *(missing)* | — | `allergens` |
| `specialInstructions` / `handlingInstructions` | *(missing)* | — | `special_instructions` |
| `availablePickupTime` | *(missing)* | `pickup_hour` *(derived)* | `available_pickup_window` |
| `pickupAddress` | `pickup_address` | — | `pickup_address` |
| `area` | *(missing)* | — | `area` |
| `coordinates[0]` | `lat` | `distance_km` *(derived)* | `latitude` |
| `coordinates[1]` | `lng` | `distance_km` *(derived)* | `longitude` |
| `imageUrl` / `imagePreview` | `image_url` | — | `image_url` (HTTP/HTTPS URL only, max 500 chars) |
| `contactPerson` | *(missing)* | — | `contact_person` |
| `contactPhone` | *(missing)* | — | `contact_phone` |
| `distanceKm` | — | `distance_km` | `distance_km` *(query-time computed)* |
| *(not in mock)* | — | `urgency_level` *(future ML)* | `urgency_score` (0–100) & `urgency_level` (`HIGH`/`MEDIUM`/`LOW`) — **rule-based, NOT ML** |

---

## Status Mapping Table (Frontend vs SQL vs Backend API)

| Backend API Status | Frontend Status | SQL (`donations.status`) | Meaning |
|---|---|---|---|
| `LISTED` | `available` | `available` | Posted by donor, open for matching/claiming |
| `MATCHED` | *(no separate state yet)* | *(not present)* | Matched to an NGO request, awaiting NGO accept/reject |
| `ACCEPTED` | `claimed` / `pickup_scheduled` | `claimed` | NGO accepted the donation / pickup arranged |
| `PICKED_UP` | `picked_up` | *(not present)* | NGO picked up the food |
| `IN_TRANSIT` | *(no separate state yet)* | `in_transit` | Food is on the way |
| `DELIVERED` | *(no separate state yet)* | *(not present)* | Arrived at NGO/shelter |
| `COMPLETED` | `completed` | `completed` | Redistribution finished |
| `CANCELLED` | *(no separate state yet)* | `cancelled` | Cancelled by owner before pickup |
| `REJECTED` | `rejected` | *(not present)* | Match rejected by NGO |
| `EXPIRED` | `expired` | `expired` | `LISTED` donation whose `pickup_deadline` has passed |

---

## Phase 3 Query-Filter Mapping (`GET /api/donations`)

| Frontend Filter Name | Backend Query Param | Notes |
|---|---|---|
| `search` | `search` | Keyword match on `food_name`, `description`, `donor_name`, `area`, `pickup_address` |
| `category` | `category` | Use the API value from the category label map below (omit when `'all'`) |
| `maxDistance` | `radius_km` | **`latitude` and `longitude` are required together with `radius_km`** (passing `radius_km` without both returns `422`) |
| `referenceCoords[0]` | `latitude` | Must be sent together with `longitude` |
| `referenceCoords[1]` | `longitude` | Must be sent together with `latitude` |
| `minQuantity` | `min_quantity` | Minimum quantity (`>= 0`) |
| `deadlineHours` | `deadline_hours` | Only `LISTED` donations expiring within this many hours |
| `dietaryType` | `food_type` | `VEG` or `NON_VEG` (accepts `non-veg`; omit when `'all'`) |
| `availableOnly` | `status=LISTED` | Send `status=LISTED` when `availableOnly` is checked |
| `status` | `status` | Use API uppercase status (omit when `'all'`) |

---

## Phase 3 Category Label Map (Frontend Label → API Value)

| Frontend Label | Backend API `food_category` |
|---|---|
| `Cooked Meals` | `COOKED_MEALS` |
| `Bakery & Bread` | `BAKERY` |
| `Fresh Produce` | `PRODUCE` |
| `Packaged Food` | `PACKAGED` |
| `Dairy & Beverages` | `DAIRY` |
| `Sweets & Snacks` | `OTHER` |

---

## Additional Frontend Notes (Phases 0–3)

- **Derived dashboard fields:** `estimatedMeals` and `estimatedValueINR` (used in `DonorDashboard.jsx`) are **not** returned by the backend — compute them on the frontend from `quantity` and `unit` if needed.
- **CORS origins:** `CORS_ORIGINS` in `backend/.env` accepts a comma-separated list, so it can hold both `http://localhost:5173` and `http://127.0.0.1:5173` (`CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`). See `backend/.env.example`.

---

## Phase 4 — NGO Food-Need Requests

> **Important distinction:** Phase 4 `/api/requests` represents **open NGO food-need requests** (used by Phase 5 rule-based matching against donor donations).
> The frontend's existing `NGORequests.jsx` claim cards (`donationId`, `donorName`, `pending`/`approved`/`rejected`) map to **Phase 5 matches**, **NOT** Phase 4 requests.

### `REQUIRE_VERIFIED_NGO` Setting
- `REQUIRE_VERIFIED_NGO=false` is the default in `backend/.env.example` and `config.py` so testing works before Phase 8 adds admin verification.
- When `true`, any `NGO` with `verified: false` calling `POST /api/requests` gets **`403 Forbidden`**:
  `"Your NGO account must be verified by an admin before creating requests."`
- **This setting will be switched to `true` after Phase 8** (`PATCH /api/admin/users/{id}/verify`) is ready.

---

### `POST /api/requests` (Protected — `NGO` only)
Creates a new `OPEN` food-need request.

- **Reuses Phase 3 enums:**
  - `food_category`: `COOKED_MEALS`, `PRODUCE`, `BAKERY`, `DAIRY`, `PACKAGED`, `OTHER` (case-insensitive)
  - `food_type`: `VEG`, `NON_VEG` (accepts `"non-veg"`)
  - `unit`: `kg`, `meals`, `packets`, `boxes`, `liters` (accepts `"litres"` alias; `"crates"` not allowed)
- **Location rule:** uses request `latitude` + `longitude` if sent (both required together); otherwise falls back to the NGO user's profile `latitude` + `longitude`; otherwise stores `null` / `null`.
- **Timezone rule:** same as Phase 3 — naive datetimes are treated as **IST (UTC+5:30)**; stored and returned as UTC ISO-8601 ending in **`Z`**.
- **Validation:** `quantity_needed > 0`, `needed_by` in the future, unknown/forbidden fields rejected (`422`).

**Request Body:**
```json
{
  "food_category": "cooked_meals",
  "food_type": "veg",
  "quantity_needed": 30,
  "unit": "kg",
  "needed_by": "2026-12-26T18:30:00",
  "notes": "Hot vegetarian meals for evening shelter dinner."
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Request created successfully",
  "data": {
    "id": "req-a1b2c3d4e5",
    "ngo_id": "usr-a1b2c3d4e5f6",
    "ngo_name": "Asha Annadaan Foundation",
    "food_category": "COOKED_MEALS",
    "food_type": "VEG",
    "quantity_needed": 30.0,
    "unit": "kg",
    "needed_by": "2026-12-26T13:00:00Z",
    "notes": "Hot vegetarian meals for evening shelter dinner.",
    "latitude": 22.528,
    "longitude": 88.3659,
    "status": "OPEN",
    "created_at": "2026-12-25T16:50:00.123456Z",
    "updated_at": "2026-12-25T16:50:00.123456Z"
  }
}
```

**Unverified NGO Error (when `REQUIRE_VERIFIED_NGO=true`, `403 Forbidden`):**
```json
{
  "success": false,
  "message": "Your NGO account must be verified by an admin before creating requests.",
  "errors": [
    "Your NGO account must be verified by an admin before creating requests."
  ]
}
```

---

### `GET /api/requests` (Protected — `NGO` or `ADMIN`)
- `NGO` sees **only its own** requests.
- `ADMIN` sees **all** requests.
- `DONOR` gets **`403 Forbidden`**.
- Any `OPEN` request past `needed_by` is returned with `status: "EXPIRED"`.

**Optional Query Parameters:**
- `status` — `OPEN`, `MATCHED`, `FULFILLED`, `CANCELLED`, `EXPIRED`
- `category` — `COOKED_MEALS`, `PRODUCE`, `BAKERY`, `DAIRY`, `PACKAGED`, `OTHER`
- `food_type` — `VEG`, `NON_VEG` (accepts `"non-veg"`)
- `min_quantity` — minimum `quantity_needed` (`>= 0`)
- `needed_within_hours` — only `OPEN` requests needed within this many hours
- `search` — case-insensitive match on `notes` and `ngo_name`

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Requests retrieved successfully",
  "data": [
    {
      "id": "req-a1b2c3d4e5",
      "ngo_id": "usr-a1b2c3d4e5f6",
      "ngo_name": "Asha Annadaan Foundation",
      "food_category": "COOKED_MEALS",
      "food_type": "VEG",
      "quantity_needed": 30.0,
      "unit": "kg",
      "needed_by": "2026-12-26T13:00:00Z",
      "notes": "Hot vegetarian meals for evening shelter dinner.",
      "latitude": 22.528,
      "longitude": 88.3659,
      "status": "OPEN",
      "created_at": "2026-12-25T16:50:00.123456Z",
      "updated_at": "2026-12-25T16:50:00.123456Z"
    }
  ]
}
```

---

### `PUT /api/requests/{request_id}` (Protected — owner `NGO` only — *extra endpoint beyond original task list*)
Partial update of editable fields (`food_category`, `food_type`, `quantity_needed`, `unit`, `needed_by`, `notes`, `latitude`, `longitude`). `extra="forbid"`.
- Non-owner / `DONOR` → `403 Forbidden`
- Missing ID → `404 Not Found`
- Editable **only while `OPEN` (and not `EXPIRED`)** → `409 Conflict` otherwise

**Request Body:**
```json
{
  "quantity_needed": 35,
  "notes": "Updated headcount for evening dinner"
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Request updated successfully",
  "data": {
    "id": "req-a1b2c3d4e5",
    "quantity_needed": 35.0,
    "notes": "Updated headcount for evening dinner",
    "status": "OPEN",
    "updated_at": "2026-12-25T17:05:00Z"
  }
}
```

---

### `PATCH /api/requests/{request_id}/cancel` (Protected — owner `NGO` only — *extra endpoint beyond original task list*)
Sets status to `CANCELLED`.
- Allowed when `OPEN` or `MATCHED`.
- Blocked with `409 Conflict` when `FULFILLED`, already `CANCELLED`, or `EXPIRED`.
- Non-owner → `403 Forbidden`; missing ID → `404 Not Found`.
- Emits `REQUEST_CANCELLED` notification to matching donor(s) if linked to active `PENDING`/`ACCEPTED` matches.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Request cancelled successfully",
  "data": {
    "id": "req-a1b2c3d4e5",
    "status": "CANCELLED",
    "updated_at": "2026-12-25T17:10:00Z"
  }
}
```

---

### Phase 4 Field-Name & Team Notes

| API Field | Frontend Status / Mapping Note | Database (`requests` table to add) |
|---|---|---|
| `id` | New request ID (e.g. `req-...`) | `id` (PK) |
| `ngo_id` | From logged-in NGO token | `ngo_id` (FK → `users.id`) |
| `ngo_name` | From NGO profile (`organization_name` or `name`) | *(joined from `users`/profile)* |
| `food_category` | Use Phase 3 category label map (`COOKED_MEALS`, etc.) | `food_category` |
| `food_type` | `VEG` / `NON_VEG` (accepts `non-veg`) | `food_type` |
| `quantity_needed` | Positive number (separate from `unit`) | `quantity_needed` `decimal(10,2)` |
| `unit` | `kg`, `meals`, `packets`, `boxes`, `liters` (`litres` alias) | `unit` |
| `needed_by` | UTC ISO-8601 (`Z`); naive = IST `UTC+5:30` | `needed_by` `datetime` |
| `notes` | Optional text (max 500 chars) | `notes` `varchar(500) NULL` |
| `latitude` | Optional (falls back to NGO profile) | `latitude` `decimal(9,6) NULL` |
| `longitude` | Optional (falls back to NGO profile) | `longitude` `decimal(9,6) NULL` |
| `status` | `OPEN`, `MATCHED`, `FULFILLED`, `CANCELLED`, `EXPIRED` | `status` |
| `created_at` / `updated_at` | UTC ISO-8601 (`Z`) | `created_at`, `updated_at` |

**What the frontend teammate must add/change for Phase 4:**
1. There is **no** request-creation form in `frontend/` yet — add one (page or modal) with fields: `food_category`, `food_type`, `quantity_needed`, `unit`, `needed_by`, `notes`, and optional `latitude`/`longitude`.
2. Keep the existing `NGORequests.jsx` claim cards (`donationId`, `donorName`, `pending`/`approved`/`rejected`) mapped to **Phase 5 matches**, NOT Phase 4 `/api/requests`.

---

## Phase 5 — Rule-Based Matching & Match Management

> **Important distinction:** Rule-based scoring (`rule_score`) is **NOT AI or ML**. ML urgency (`ml_urgency`, `ml_probability`, `ml_probabilities`) comes strictly from `PredictionService.predict_urgency(...)`. While the ML model is not integrated yet, `ml_available` is `false`, ML fields are `null`, and `final_score` equals `rule_score`. See [ML_INTEGRATION.md](./ML_INTEGRATION.md).

### Scoring Weights (in `app/services/matching_service.py`)
- **Rule-based (`rule_score`, `0–100`):**
  - `WEIGHT_CATEGORY = 25`
  - `WEIGHT_FOOD_TYPE = 20`
  - `WEIGHT_QUANTITY = 20`
  - `WEIGHT_DISTANCE = 15` (`<=2 km`: 15, `<=5`: 12, `<=10`: 8, `<=20`: 4, `>20`: 0; missing coords = neutral `7.5`)
  - `WEIGHT_DEADLINE = 10`
  - `WEIGHT_REQUIREMENTS = 10`
- **Combined ranking (`final_score`, `0–100`):**
  - `FINAL_RULE_WEIGHT = 0.75`, `FINAL_ML_WEIGHT = 0.25`
  - `ML_URGENCY_POINTS = {"high": 100.0, "medium": 60.0, "low": 20.0}`
  - When `ml_available` is `false`: `final_score = rule_score`.

### Status Rules
- Donations **stay `LISTED`** while matches are `PENDING` and on reject.
- Donations become **`ACCEPTED`** only when a match is accepted (or directly claimed).
- On accept / claim: competing `PENDING` matches for the same donation become **`REJECTED`**; linked request (if any) becomes **`MATCHED`**.
- On reject: match becomes **`REJECTED`**; linked request returns to **`OPEN`** (if `MATCHED`).
- Guarded with a shared `threading.RLock()` so two simultaneous accepts produce one `200` and one `409`.
- `REQUIRE_VERIFIED_NGO` applies to both `accept` and `claim`.

---

### `GET /api/matches/recommended` (Protected — `NGO` or `DONOR`)
Scores eligible active pairs (`LISTED` non-expired donations ↔ `OPEN` non-expired requests), **creates or updates** stored `PENDING` match records (never duplicates), and returns them sorted by `final_score` descending.
- **`NGO`** gets recommended donations for its open requests.
- **`DONOR`** gets suitable NGO matches for its `LISTED` donations.

**Success Response (`200 OK` — current placeholder ML fallback):**
```json
{
  "success": true,
  "message": "Recommended matches retrieved successfully",
  "data": [
    {
      "id": "mat-a1b2c3d4e5",
      "donation_id": "don-1234567890",
      "request_id": "req-0987654321",
      "ngo_id": "usr-ngo-1",
      "donor_id": "usr-donor-1",
      "rule_score": 97.0,
      "ml_urgency": null,
      "ml_probability": null,
      "ml_probabilities": null,
      "ml_available": false,
      "final_score": 97.0,
      "reasons": [
        "Rule-based: Category match (COOKED_MEALS) (+25.0)",
        "Rule-based: Food type match (VEG) (+20.0)",
        "Rule-based: Quantity fit (30 vs 30 kg) (+20.0)",
        "Rule-based: Distance 0.0 km (+15.0)",
        "Rule-based: Pickup deadline meets NGO needed_by time (+10.0)",
        "Rule-based: NGO notes match 70% of keywords (+7.0)",
        "ML urgency unavailable (not available yet); ranked by rule_score only."
      ],
      "distance_km": 0.0,
      "status": "PENDING",
      "created_at": "2026-12-26T13:30:00.123456Z",
      "updated_at": "2026-12-26T13:30:00.123456Z"
    }
  ]
}
```

*(When `PredictionService` is connected later, `ml_available` becomes `true`, `ml_urgency` is `"high" | "medium" | "low"`, `ml_probability` and `ml_probabilities` are filled, `final_score` blends `0.75 * rule_score + 0.25 * ML_URGENCY_POINTS[ml_urgency]`, and `reasons` includes `"ML-predicted urgency: high (84% confidence)"`.)*

---

### `POST /api/matches/claim/{donation_id}` (Protected — `NGO` only — *extra endpoint beyond original task list*)
Direct claim without a Phase 4 request (matches the frontend's existing **Claim** button). Creates a match with `request_id: null` and accepts it atomically (`201 Created`).
- Already accepted / unavailable / expired → `409 Conflict`
- Missing donation → `404 Not Found`
- Unverified/rejected NGO when `REQUIRE_VERIFIED_NGO=true` → `403 Forbidden`

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Donation claimed successfully",
  "data": {
    "id": "mat-direct0001",
    "donation_id": "don-1234567890",
    "request_id": null,
    "ngo_id": "usr-ngo-1",
    "donor_id": "usr-donor-1",
    "rule_score": 100.0,
    "ml_urgency": null,
    "ml_probability": null,
    "ml_probabilities": null,
    "ml_available": false,
    "final_score": 100.0,
    "reasons": [
      "Rule-based: Direct claim by NGO (no linked request)",
      "Rule-based: Distance 2.4 km",
      "ML urgency unavailable (not available yet); ranked by rule_score only."
    ],
    "distance_km": 2.4,
    "status": "ACCEPTED",
    "created_at": "2026-12-26T14:00:00Z",
    "updated_at": "2026-12-26T14:00:00Z"
  }
}
```

---

### `PATCH /api/matches/{match_id}/accept` (Protected — owner `NGO` only)
Accepts a `PENDING` match atomically.
- Non-owner / `DONOR` → `403 Forbidden`
- Missing match → `404 Not Found`
- Duplicate accept / expired / unavailable donation / competing accept lost race → `409 Conflict`

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Match accepted successfully",
  "data": {
    "id": "mat-a1b2c3d4e5",
    "donation_id": "don-1234567890",
    "request_id": "req-0987654321",
    "status": "ACCEPTED",
    "updated_at": "2026-12-26T14:05:00Z"
  }
}
```

---

### `PATCH /api/matches/{match_id}/reject` (Protected — owner `NGO` only)
Rejects a `PENDING` match. Donation **stays `LISTED`**, linked request returns to `OPEN` (if `MATCHED`).

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Match rejected successfully",
  "data": {
    "id": "mat-a1b2c3d4e5",
    "donation_id": "don-1234567890",
    "request_id": "req-0987654321",
    "status": "REJECTED",
    "updated_at": "2026-12-26T14:08:00Z"
  }
}
```

---

### Frontend & Database Team Notes (Phase 5)
- **Frontend:**
  - Wire the `Claim` / `Request Donation` button (`FoodDiscovery.jsx`, `MapPage.jsx`, `NGODashboard.jsx`) to `POST /api/matches/claim/{donation_id}`.
  - Map `NGORequests.jsx` claim cards to **matches** (`PENDING` → `pending`, `ACCEPTED` → `approved`, `REJECTED` → `rejected`).
  - Display `final_score`, `rule_score`, `ml_urgency`, `ml_probability`, and `reasons` clearly distinguishing `"Rule-based"` vs `"ML-predicted urgency"`.
- **Database teammate:**
  - Upgrade `claims` → `matches` table with columns: `id`, `donation_id` (FK), `request_id` (FK, nullable), `ngo_id` (FK), `donor_id` (FK), `rule_score`, `ml_urgency`, `ml_probability`, `ml_probabilities` (JSON), `ml_available`, `final_score`, `reasons` (JSON), `distance_km`, `status`, `created_at`, `updated_at`.
  - Drop `UNIQUE` on `donation_id` if storing rejected/expired history; enforce only **one active `ACCEPTED` match per donation** (transaction + `SELECT ... FOR UPDATE` when migrating).

---

## Phase 6 — Donation Tracking

Tracking is keyed by **`match_id`** (not `donation_id`). An initial `ACCEPTED` history entry is automatically created whenever a match is accepted (`PATCH /api/matches/{id}/accept`) or directly claimed (`POST /api/matches/claim/{donation_id}`).

### Single Transitions & Permissions Table
| From Status | Allowed To Status | Who May Do It (participant only, or `ADMIN`) |
|---|---|---|
| `ACCEPTED` | `PICKED_UP` | Owner `NGO` or `ADMIN` |
| `ACCEPTED` | `CANCELLED` | Owner `NGO`, owner `DONOR`, or `ADMIN` |
| `PICKED_UP` | `IN_TRANSIT` | Owner `NGO` or `ADMIN` |
| `IN_TRANSIT` | `DELIVERED` | Owner `NGO` or `ADMIN` |
| `DELIVERED` | `COMPLETED` | Owner `NGO`, owner `DONOR`, or `ADMIN` |
| `COMPLETED` / `CANCELLED` | *(terminal — none)* | Nobody (`409`) |
| `PENDING` / `REJECTED` / `EXPIRED` | *(not trackable)* | Nobody (`409`) |

- Invalid jumps, backwards moves, and updates on terminal/non-trackable matches return **`409 Conflict`**.
- Unknown status values return **`422 Unprocessable Entity`**.
- Wrong role or non-participant returns **`403 Forbidden`**.

### Status Ownership & Cancel Rules at `ACCEPTED`
- **`match.status`** stays `ACCEPTED` during delivery (becomes `CANCELLED` only on cancel).
- **`donation.status`** and tracking **`current_status`** advance through `PICKED_UP → IN_TRANSIT → DELIVERED → COMPLETED`.
- Linked request (if any) becomes **`FULFILLED`** when tracking reaches `COMPLETED`.
- **NGO cancels at `ACCEPTED`:** match → `CANCELLED`, linked request → `OPEN` (if `MATCHED`), **donation → returns to `LISTED`** (another NGO can take it!).
- **Donor cancels at `ACCEPTED`** (via `POST /api/tracking/{match_id}` **or** Phase 3 `PATCH /api/donations/{id}/cancel`): match → `CANCELLED`, linked request → `OPEN` (if `MATCHED`), **donation → `CANCELLED`**.
- **Admin cancels at `ACCEPTED`:** match → `CANCELLED`, linked request → `OPEN` (if `MATCHED`), **donation → `CANCELLED`**.
- Phase 3 cancel rules remain enforced (**blocked with `409` after `PICKED_UP`**).

---

### `GET /api/tracking/{match_id}` (Protected — owner `NGO`, owner `DONOR`, or `ADMIN`)
Returns current tracking status, donation status, allowed next statuses, and full chronological history.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Tracking details retrieved successfully",
  "data": {
    "match_id": "mat-a1b2c3d4e5",
    "donation_id": "don-1234567890",
    "request_id": "req-0987654321",
    "current_status": "PICKED_UP",
    "donation_status": "PICKED_UP",
    "allowed_next_statuses": ["IN_TRANSIT"],
    "history": [
      {
        "id": "trk-1111111111",
        "match_id": "mat-a1b2c3d4e5",
        "from_status": null,
        "to_status": "ACCEPTED",
        "changed_by_id": "usr-ngo-1",
        "changed_by_role": "NGO",
        "changed_by_name": "Asha Annadaan Foundation",
        "note": "Match accepted",
        "timestamp": "2026-12-26T19:50:00.123456Z"
      },
      {
        "id": "trk-2222222222",
        "match_id": "mat-a1b2c3d4e5",
        "from_status": "ACCEPTED",
        "to_status": "PICKED_UP",
        "changed_by_id": "usr-ngo-1",
        "changed_by_role": "NGO",
        "changed_by_name": "Asha Annadaan Foundation",
        "note": "Collected in insulated boxes",
        "timestamp": "2026-12-26T19:55:00.123456Z"
      }
    ]
  }
}
```

---

### `POST /api/tracking/{match_id}` (Protected — role per transitions table)
Advances the delivery status and appends a new history entry.

**Request Body (`extra="forbid"`):**
```json
{
  "status": "PICKED_UP",
  "note": "Collected in insulated boxes"
}
```

**Success Response (`200 OK`):** returns the updated `TrackingResponse` (same schema as `GET /api/tracking/{match_id}` above, with the new history entry appended and updated `allowed_next_statuses`).

---

### Frontend & Database Team Notes (Phase 6)
- **Frontend:**
  - The frontend's **`pickup_scheduled`** step maps to **`ACCEPTED`**.
  - Add **`IN_TRANSIT`** (`"Start Transit"`) and **`DELIVERED`** (`"Mark Delivered"`) steps/buttons in `ActivePickups.jsx`, `DonationTimeline.jsx`, and `StatusBadge.jsx`.
  - Pass **`match_id`** (not `donation_id`) to `GET`/`POST /api/tracking/{match_id}`.
- **Database teammate:**
  - Add a **`tracking_history`** table replacing the flat timestamp columns on `claims`:
    `id` (PK), `match_id` (FK → `matches.id`), `from_status` (`varchar(30) NULL`), `to_status` (`varchar(30)`), `changed_by_id` (FK → `users.id`), `changed_by_role` (`DONOR`/`NGO`/`ADMIN`), `changed_by_name` (`varchar(120)`), `note` (`varchar(500) NULL`), `timestamp` (`datetime`).

---

## Phase 7 — Notifications

Notifications are generated automatically by the backend services when key events occur, and **`DEADLINE_NEAR`** alerts are computed on fetch (no background scheduler required).

### Privacy & Recipient Rules
- **Privacy:** notification messages **never** contain secrets, passwords, phone numbers, or email addresses.
- **No self-notifications:** the user who performed the action is never notified of their own action.
- **Internal `dedupe_key`:** stored internally for deduplicating `DEADLINE_NEAR` alerts (`deadline_near:{donation_id}:{user_id}`), and **never** returned in the API JSON.

| Notification `type` | Trigger Event | Recipient |
|---|---|---|
| `MATCH_FOUND` | New `PENDING` match created in `GET /api/matches/recommended` (never on refresh updates) | **`NGO` only** (NOT donor) |
| `MATCH_ACCEPTED` | `PATCH /api/matches/{id}/accept` or `POST /api/matches/claim/{donation_id}` | **`DONOR` only** |
| `MATCH_REJECTED` | Manual reject by NGO → `DONOR` only; competing match auto-rejected when another NGO accepts → competing `NGO` | Other party |
| `STATUS_CHANGED` | `POST /api/tracking/{match_id}` | Other party (`NGO` acted → `DONOR`; `DONOR` acted → `NGO`; `ADMIN` → both) |
| `DONATION_CANCELLED` | Phase 3 `PATCH /api/donations/{id}/cancel` on an `ACCEPTED` donation | Assigned **`NGO` only** |
| `REQUEST_CANCELLED` | Phase 4 `PATCH /api/requests/{id}/cancel` on a request linked to an active `PENDING`/`ACCEPTED` match | Matching **`DONOR`(s) only** |
| `DEADLINE_NEAR` | Computed on `GET /api/notifications` (`DEADLINE_NEAR_HOURS = 3`) for active `LISTED`/`ACCEPTED` donations within 3h (deduplicated via `dedupe_key`) | `DONOR` (own `LISTED`/`ACCEPTED`) & assigned `NGO` (`ACCEPTED`) |

---

### `GET /api/notifications` (Protected — own notifications only)
Returns the current user's notifications ordered **newest first**, plus `unread_count`. Supports optional `?unread_only=true` query parameter (`unread_count` always reports the user's total unread count).

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Notifications retrieved successfully",
  "data": {
    "unread_count": 2,
    "notifications": [
      {
        "id": "ntf-a1b2c3d4e5",
        "user_id": "usr-donor-1",
        "type": "MATCH_ACCEPTED",
        "title": "Donation accepted",
        "message": "An NGO has accepted your donation 'Veg Biryani Trays'.",
        "donation_id": "don-1234567890",
        "match_id": "mat-0987654321",
        "request_id": "req-5555555555",
        "is_read": false,
        "created_at": "2026-12-27T14:20:00.123456Z"
      }
    ]
  }
}
```

---

### `PATCH /api/notifications/{notification_id}/read` (Protected — owner only)
Marks a single notification as read.
- Missing notification ID → **`404 Not Found`**
- Belongs to another user → **`403 Forbidden`**

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Notification marked as read",
  "data": {
    "id": "ntf-a1b2c3d4e5",
    "user_id": "usr-donor-1",
    "type": "MATCH_ACCEPTED",
    "title": "Donation accepted",
    "message": "An NGO has accepted your donation 'Veg Biryani Trays'.",
    "donation_id": "don-1234567890",
    "match_id": "mat-0987654321",
    "request_id": "req-5555555555",
    "is_read": true,
    "created_at": "2026-12-27T14:20:00.123456Z"
  }
}
```

---

### `PATCH /api/notifications/read-all` (Protected — own notifications only)
> **Extra endpoint note:** `PATCH /api/notifications/read-all` is an **extra endpoint beyond the original task list**, added to match `DashboardHeader.jsx`'s existing **"Mark all read"** button.

Marks all of the authenticated user's unread notifications as read without affecting any other user's notifications. Returns the updated list with `unread_count: 0`.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "All notifications marked as read",
  "data": {
    "unread_count": 0,
    "notifications": [
      {
        "id": "ntf-a1b2c3d4e5",
        "user_id": "usr-donor-1",
        "type": "MATCH_ACCEPTED",
        "title": "Donation accepted",
        "message": "An NGO has accepted your donation 'Veg Biryani Trays'.",
        "donation_id": "don-1234567890",
        "match_id": "mat-0987654321",
        "request_id": "req-5555555555",
        "is_read": true,
        "created_at": "2026-12-27T14:20:00.123456Z"
      }
    ]
  }
}
```

---

### Frontend & Database Team Notes (Phase 7)
- **Frontend (`DashboardHeader.jsx`):**
  - Map API **`message`** → frontend **`detail`**.
  - Map API **`is_read`** → frontend **`!unread`** (`unread = !is_read`).
  - Use **`unread_count`** directly for the notification bell dot/badge count.
  - Wire clicking a notification to `PATCH /api/notifications/{id}/read`, and wire **"Mark all read"** to `PATCH /api/notifications/read-all`.
  - Use `created_at` (UTC `Z`) for formatting relative `time` labels.
- **Database teammate:**
  - Add a **`notifications`** table (none exists in `database/foodloop_db.sql` yet):
    `id` (`varchar(36)` PK), `user_id` (`varchar(36)` FK → `users.id`), `type` (`varchar(40)`), `title` (`varchar(160)`), `message` (`varchar(500)`), `donation_id` (`varchar(36) NULL` FK), `match_id` (`varchar(36) NULL` FK), `request_id` (`varchar(36) NULL` FK), `is_read` (`boolean DEFAULT false`), `dedupe_key` (`varchar(160) NULL UNIQUE`), `created_at` (`datetime`).

---

## Phase 8 — Admin

All Phase 8 endpoints are **`ADMIN` only** (`401` if unauthenticated, **`403 Forbidden`** for `DONOR` and `NGO`). Standard `{success, message, data}` JSON envelope, `snake_case`, UTC `Z` timestamps, and passwords/hashes are never returned.

### `REQUIRE_VERIFIED_NGO` Final-Demo Note
- `backend/.env.example` keeps **`REQUIRE_VERIFIED_NGO=false`** by default so early testing works without extra steps.
- **For the final demo**, set **`REQUIRE_VERIFIED_NGO=true`** in your local `backend/.env` so unverified (`PENDING_VERIFICATION`) and `REJECTED` NGOs receive `403 Forbidden` when trying to create requests, accept matches, or claim donations until an admin verifies them via `PATCH /api/admin/users/{id}/verify`.

### Deferred Feature Note (`Suspend / Activate`)
- **`Suspend / Activate`** (shown in `AdminDashboard.jsx` and backed by `users.is_active` in `database/foodloop_db.sql`) is intentionally **left out of Phase 8** as a possible later addition.

---

### `GET /api/admin/dashboard` (`ADMIN` only)
Returns **real live counts** computed directly from the repositories (no mock/sample chart series). `donations_by_status` and `requests_by_status` use effective status (so overdue `LISTED` donations and overdue `OPEN` requests are counted under `EXPIRED`).

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Admin dashboard retrieved successfully",
  "data": {
    "total_users": 5,
    "total_donors": 1,
    "total_ngos": 3,
    "total_admins": 1,
    "pending_verification_ngos": 1,
    "verified_ngos": 1,
    "total_donations": 2,
    "donations_by_status": {
      "LISTED": 1,
      "MATCHED": 0,
      "ACCEPTED": 0,
      "PICKED_UP": 0,
      "IN_TRANSIT": 0,
      "DELIVERED": 0,
      "COMPLETED": 0,
      "CANCELLED": 0,
      "REJECTED": 0,
      "EXPIRED": 1
    },
    "total_requests": 2,
    "requests_by_status": {
      "OPEN": 1,
      "MATCHED": 0,
      "FULFILLED": 0,
      "CANCELLED": 0,
      "EXPIRED": 1
    },
    "total_matches": 1,
    "matches_by_status": {
      "PENDING": 1,
      "ACCEPTED": 0,
      "REJECTED": 0,
      "CANCELLED": 0,
      "EXPIRED": 0
    },
    "total_notifications": 1,
    "unread_notifications": 1
  }
}
```

---

### `GET /api/admin/users` (`ADMIN` only — *extra endpoint beyond original task list*)
Returns a list of `UserResponse` objects (newest first; never contains `password` or `password_hash`).

**Optional Query Parameters:**
- `role` — `DONOR`, `NGO`, or `ADMIN`
- `verified` — `true` or `false`
- `status` — `ACTIVE`, `PENDING_VERIFICATION`, or `REJECTED`
- `search` — case-insensitive match on `name`, `email`, and `organization_name`

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": [
    {
      "id": "usr-ngo-1",
      "name": "Rohan Sen",
      "email": "ngo@example.com",
      "phone": "+91 90000 00002",
      "role": "NGO",
      "organization_name": "Asha Annadaan Foundation",
      "organization_address": "18 Gariahat Road, Kolkata",
      "registration_number": "NGO-EXAMPLE-0001",
      "address": "18 Gariahat Road, Kolkata 700019",
      "latitude": 22.528,
      "longitude": 88.3659,
      "verified": false,
      "status": "PENDING_VERIFICATION",
      "created_at": "2026-12-27T10:00:00Z"
    }
  ]
}
```

---

### `PATCH /api/admin/users/{user_id}/verify` (`ADMIN` only — *extra endpoint beyond original task list*)
Verifies or rejects an `NGO` account.
- **Optional request body (`extra="forbid"`):** `{"action": "verify" | "reject"}` (defaults to `"verify"` when omitted).
- `"verify"` → sets `verified = true`, `status = "ACTIVE"`.
- `"reject"` → sets `verified = false`, `status = "REJECTED"` (behaves like an unverified NGO when `REQUIRE_VERIFIED_NGO=true`).
- Missing user ID → **`404 Not Found`**
- Target user is not an `NGO` → **`409 Conflict`**
- Invalid `action` or unknown field → **`422 Unprocessable Entity`**

**Request Body (optional):**
```json
{
  "action": "verify"
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "NGO verified successfully",
  "data": {
    "id": "usr-ngo-1",
    "role": "NGO",
    "verified": true,
    "status": "ACTIVE"
  }
}
```

---

### `GET /api/admin/donations` (`ADMIN` only — *extra endpoint beyond original task list*)
Returns all platform donations using effective status (`EXPIRED` for overdue `LISTED`).

**Optional Query Parameters:** `status`, `category`, `food_type`, `donor_id`, `search` (`food_name`, `donor_name`, `area`, `pickup_address`).

**Success Response (`200 OK`):** returns `{ "success": true, "message": "Admin donations retrieved successfully", "data": [ ...DonationResponse ] }`.

---

### `GET /api/admin/matches` (`ADMIN` only — *extra endpoint beyond original task list*)
Returns all platform matches (newest first).

**Optional Query Parameters:** `status`, `donation_id`, `ngo_id`, `donor_id`.

**Success Response (`200 OK`):** returns `{ "success": true, "message": "Admin matches retrieved successfully", "data": [ ...MatchResponse ] }`.

---

### Frontend & Database Team Notes (Phase 8)
- **Frontend (`AdminDashboard.jsx`):**
  - Map `joinedAt` ← `created_at`, `organizationName` ← `organization_name`, and lowercase `role`/`status` when passing to `StatusBadge`.
  - Wire the 6 KPI cards to `GET /api/admin/dashboard` (keep the monthly growth chart clearly labeled as demo/sample since the backend returns real totals only).
  - Wire **Verify NGO** (and optionally add a **Reject NGO** button) to `PATCH /api/admin/users/{id}/verify`.
  - Add a **Matches** tab calling `GET /api/admin/matches`.
  - Note: `city` and `claimedBy` are not returned on `UserResponse` / `DonationResponse` yet.
- **Database teammate (`database/foodloop_db.sql`):**
  - Map `ngo_profiles.verification_status` (`pending` / `verified` / `rejected`) ↔ API `(verified, status)`:
    - `pending` → `verified: false, status: "PENDING_VERIFICATION"`
    - `verified` → `verified: true, status: "ACTIVE"`
    - `rejected` → `verified: false, status: "REJECTED"`
  - Optional columns for the future MySQL repository: `verified_by` and `verified_at` (already present in `ngo_profiles`).
  - `users.is_active` (for `Suspend / Activate`) is not exposed by the API yet.
