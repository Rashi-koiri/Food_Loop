# FoodLoop Backend API Documentation

> **Living document** — updated through **Phase 2 (User APIs)**. More sections will be added as later phases are completed.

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
