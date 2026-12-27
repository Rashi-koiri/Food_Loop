CURRENT PHASE: PHASE 9 - Finish (done)

=== CURRENT STATE (already done, do NOT redo) ===
- Repo: FOODLOOP_main (GitHub: Rashi-koiri/Food_Loop). Default
  branch is frontend-development, owned by my teammate for the
  React frontend.
- I am working on branch backend-development (never switch
  branches or touch frontend-development).
- OS: Windows, PowerShell, Python 3.14.
- backend/venv exists and is active. Packages already installed:
  fastapi[standard], uvicorn, pydantic-settings, PyJWT,
  pwdlib[argon2], pytest. backend/requirements.txt and
  backend/.gitignore already exist. Do NOT delete or recreate
  venv, and do NOT edit venv/.
- - Run all commands from the backend/ folder. Always use the venv's
  Python explicitly (your own terminal may not have the venv
  active):
  Server:  venv\Scripts\python -m uvicorn app.main:app --reload
  Tests:   venv\Scripts\python -m pytest
  Install: venv\Scripts\python -m pip install <package>
  Never use plain "python", "pip", "uvicorn" or "pytest", and never
  install packages globally.- If you need a new package, tell me which one and why, and wait
  for approval. Then update requirements.txt.
- Never print or invent real secrets. Put only placeholder values
  in .env.example, and I will create my own .env.

=== GIT STATUS SO FAR ===
- I already made and pushed ONE commit, "Set up backend
  environment" (backend/.gitignore and backend/requirements.txt),
  with: git push -u origin backend-development. The branch is
  published on GitHub, so plain "git push" now works.
- From now on, do NOT run git add, commit or push yourself. I run
  Git manually from the FOODLOOP_main folder.
- At the end of EVERY phase, after your summary, give me a
  "Git commands" section with:
  1. git status -u, and what files I should see (only backend/
     files, nothing from venv/, no .env).
  2. git add backend
  3. git commit -m "<a clear message for this phase>"
  4. git push
  5. A one-line explanation of what each command does, in simple
     English, because I am a beginner.
- Warn me if any file that should not be uploaded appears
  (.env, venv/, __pycache__, or anything outside backend/).
- Do not edit .gitignore except to add lines.

You are helping me build the backend for FoodLoop, a surplus-food
redistribution platform. I am a beginner at Python backends, so
explain things in simple English.

=== HARD RULES (follow in every phase) ===
1. Work ONLY inside backend/. Never touch frontend/, database/ or ml/.
2. Stack: Python, FastAPI, Pydantic, JWT (PyJWT), password hashing
   (pwdlib with Argon2), Uvicorn, Pytest.
3. Do NOT: create a MySQL database, tables, SQL scripts, SQLAlchemy
   models or any MySQL connection. Do NOT train ML models, create
   prediction datasets or implement demand forecasting. Another
   teammate does these.
4. Use temporary in-memory repositories with sample data. Routes
   call services, services call repositories. Define repository
   interfaces so a MySQL repository can replace the in-memory one
   without changing routes or services.
5. The matching service is rule-based. Never call it AI or ML in
   code, comments or docs.
6. Secrets (JWT secret, admin password) come from environment
   variables in .env. Never hardcode them or put real values in
   any file. Provide a .env.example.
7. Work on ONE phase at a time. When a phase is done, STOP, show a
   summary and wait for me to say "start phase N". Never begin the
   next phase on your own.
8. Follow backend/docs/WORKFLOW.md strictly. If you want to
   change the plan, ask me first.
9. ML is built by a teammate, so leave a clean connection point:
   - Create services/prediction_service.py with an interface
     (abstract class) such as PredictionService, with methods like
     predict_demand(area, category, date_range).
   - Add a placeholder implementation that returns "not available
     yet" (HTTP 501 if exposed through an API). It must NOT
     return fake numbers, sample predictions or made-up forecasts.
   - Routes and services depend on the interface only, so my
     teammate can drop in the trained model later without
     rewriting the API.
   - Never claim a trained model is integrated.

=== DOCS ===
backend/docs/WORKFLOW.md (this file)
 - Under each phase, keep a checklist ("- [ ]" items). Tick items
   off as phases finish. Do not delete, reword or reorder rules or
   phases without asking me.
backend/docs/HOW_IT_WORKS.md
 - After each phase, add a beginner-friendly section: purpose,
   files created, what each function does, the request flow, and
   example request/response JSON. Keep a glossary (JWT, hashing,
   route, schema, service, repository, status code).

=== TARGET STRUCTURE (create gradually, per phase) ===
backend/
  app/
    main.py
    core/ (config.py, security.py, dependencies.py, responses.py,
           exceptions.py)
    schemas/        (Pydantic request/response models)
    routers/        (HTTP routes only, no business logic)
    services/       (business rules, including matching_service.py)
    repositories/   (base interfaces + in_memory implementations)
  tests/
  docs/
  .env.example  requirements.txt  README.md

=== API RESPONSE FORMAT ===
Success: {"success": true, "message": "...", "data": ...}
Error:   {"success": false, "message": "...", "errors": [...]}
Use correct status codes: 200, 201, 400, 401, 403, 404, 409, 422.
Validation errors must have readable messages.

=== PHASES ===

PHASE 0 - Setup
 - Folder structure, main.py, config via pydantic-settings, .env.example
 - CORS for the React dev URL from env (default http://localhost:5173)
 - Global exception handlers matching the response format above
 - GET /api/health, Swagger at /docs
 - Base repository interface and in-memory store pattern
 - Update requirements.txt
 Done when: server runs with
 "uvicorn app.main:app --reload" and /docs opens.
 Checklist:
 - [x] Folder structure, main.py, config via pydantic-settings, .env.example
 - [x] CORS for the React dev URL from env (default http://localhost:5173)
 - [x] Global exception handlers matching the response format above
 - [x] GET /api/health, Swagger at /docs
 - [x] Base repository interface and in-memory store pattern
 - [x] Update requirements.txt
 - [x] Server runs with "venv\Scripts\python -m uvicorn app.main:app --reload" and /docs opens

PHASE 1 - Authentication
 - POST /api/auth/register: role DONOR or NGO only. Fields: name,
   email (unique), password (min length rule), role, organization
   name, phone, address, latitude, longitude. ADMIN can never be
   created through this route.
 - POST /api/auth/login returns a JWT access token (user id, role,
   expiry from env) and basic user info.
 - Argon2 password hashing, never store or return passwords.
 - Dependencies: get_current_user and require_role(...).
 - Create the first ADMIN from env values on startup, using the
   in-memory repository.
 - Tests: register, duplicate email, login, wrong password,
   missing fields, no token, invalid token, expired token.
 Done when: register, login and an example protected route work in
 /docs with the Authorize button.
 FRONTEND CONTRACT (decided after reading the frontend):
 - Role input is case-insensitive (donor/DONOR); stored and
   returned as DONOR, NGO, ADMIN.
 - API JSON uses snake_case. Register body: name, email, password,
   role, phone, address, organization_name (required if NGO),
   organization_address, registration_number, latitude, longitude
   (latitude/longitude optional, validated ranges).
 - Password minimum length 8 on register. No length rule on login.
 - User object returned: id, name, email, phone, role,
   organization_name, organization_address, registration_number,
   address, latitude, longitude, verified (false for NGO until an
   admin verifies), status, created_at. Never return the password.
 - Login returns {access_token, token_type, user}.
 - Responses use {success, message, data} and errors use
   {success, message, errors}.
 - Document a field-name mapping table (frontend name -> API name)
   in docs/API_DOCS.md, and list what the frontend must change.
 Checklist:
 - [x] POST /api/auth/register: role DONOR or NGO only, unique email, password min length, never create ADMIN
 - [x] POST /api/auth/login: return JWT access token (user id, role, expiry from env) and basic user info
 - [x] Argon2 password hashing; never store or return passwords
 - [x] Dependencies: get_current_user and require_role(...)
 - [x] Create the first ADMIN from env values on startup using the in-memory repository
 - [x] Tests: register, duplicate email, login, wrong password, missing fields, no token, invalid token, expired token
 - [x] Register, login, and an example protected route work in /docs with the Authorize button
 - [x] Follow the Frontend Contract above and start docs/API_DOCS.md
   with the register and login examples and the field-name table

PHASE 2 - User APIs
 - GET /api/users/me, PUT /api/users/me (cannot change role, email
   or verification status).
 - Tests: unauthorized access, profile update, forbidden fields.
 FRONTEND CONTRACT (decided after reading the frontend):
 - Endpoints: GET /api/users/me and PUT /api/users/me, returning
   {success, message, data: UserResponse} (same Phase 1 user shape).
 - Editable fields on PUT /api/users/me (all optional for partial
   updates; same validation rules as register): name, phone,
   address, organization_name (cannot be cleared to empty/null for
   NGO), organization_address, registration_number, latitude
   (-90 to 90), longitude (-180 to 180).
 - Forbidden fields (id, role, verified, status, created_at,
   password, password_hash, and any unknown field) return 422
   naming the field.
 - Email rule: if PUT /api/users/me includes email and it equals
   the current user's email (case-insensitive), ignore it; if it
   is different, return 422 with message "Email cannot be changed".
 - Keep city and area out of Phase 2 (use address + latitude and
   longitude). Password change and notification preference storage
   are also out of scope for Phase 2.
 - Frontend notes for docs/API_DOCS.md: make email read-only in
   DonorSettings.jsx and NGOSettings.jsx; map registrationId ->
   registration_number and organizationName -> organization_name;
   build coordinates ([latitude, longitude]) on the frontend from
   latitude and longitude.
 Checklist:
 - [x] GET /api/users/me
 - [x] PUT /api/users/me (cannot change role, email, or verification status)
 - [x] Tests: unauthorized access, profile update, forbidden fields

PHASE 3 - Donations
 - POST /api/donations (DONOR only): food name, category,
   description, quantity and unit (kg or meals), preparation time,
   veg/non-veg, storage conditions, allergens, pickup address,
   latitude, longitude, pickup deadline, image URL, contact.
 - GET /api/donations with filters: category, status, food type,
   minimum quantity, and location (latitude, longitude, radius_km
   using the Haversine formula, sorted by distance).
 - GET /api/donations/{id}, PUT /api/donations/{id}, PATCH
   /api/donations/{id}/cancel.
 - Validate: quantity > 0, deadline in the future and after
   preparation time. Only the owner can edit or cancel. Editing is
   blocked once the donation is past LISTED. Cancelling is blocked
   after pickup.
 - Add urgency_score based on time left before the deadline (a
   simple rule, not ML).
 - Seed a few sample donations.
 - Tests: validation, ownership, cancel rules, filters.
 FRONTEND CONTRACT (decided after reading frontend, database/, ml/):
 - Field names (snake_case): food_name, food_category, description,
   quantity, unit, food_type, prepared_at, pickup_deadline,
   storage_conditions, allergens, special_instructions,
   available_pickup_window, pickup_address, area, latitude,
   longitude, image_url, contact_person, contact_phone.
   Auto/read-only response fields: id, donor_id, donor_name, status,
   urgency_score, urgency_level, distance_km (when location query
   is provided), created_at, updated_at.
 - food_category enum (matches SQL + ML, case-insensitive input,
   stored uppercase): COOKED_MEALS, PRODUCE, BAKERY, DAIRY,
   PACKAGED, OTHER.
 - food_type enum (case-insensitive, accepts "non-veg"): VEG,
   NON_VEG.
 - unit enum (case-insensitive, accepts "litres" as alias for
   "liters"; drop "crates"): kg, meals, packets, boxes, liters.
 - Statuses: LISTED, MATCHED, ACCEPTED, PICKED_UP, IN_TRANSIT,
   DELIVERED, COMPLETED, CANCELLED, REJECTED, EXPIRED (a LISTED
   donation past its pickup_deadline is shown as EXPIRED).
 - Images: image_url only (optional HTTP/HTTPS URL, max 500 chars).
   Reject base64 data:image strings with 422.
 - Timezone rule: naive datetimes (no offset/Z) are treated as IST
   (UTC+5:30, fixed offset, no extra package). Datetimes with an
   offset or Z are converted to UTC. Always store and return UTC
   ISO-8601 strings ending in Z.
 - Sample seeding: seed 2 clearly-marked sample DONOR accounts with
   random unguessable passwords generated at startup (never printed
   or stored in any file) to own the seeded Kolkata/Howrah sample
   donations. Seed ONLY when SEED_SAMPLE_DATA=true in .env /
   .env.example. Tests always use an empty store. Seeded deadlines
   are relative to now.
 - Filters on GET /api/donations: category, status, food_type,
   min_quantity, latitude + longitude + radius_km (Haversine,
   sorted nearest-first), search, deadline_hours.
 - Urgency: urgency_score (0-100) and urgency_level (HIGH/MEDIUM/
   LOW) are RULE-BASED from time left before pickup_deadline, NOT ML.
 - Rule 9 PredictionService placeholder: method accepts the same 5
   inputs as ml/predict.py (food_category, quantity,
   hours_until_expiry, distance_km, pickup_hour) and returns "not
   available yet" (never imports or calls anything in ml/, never
   returns fake predictions).
 - Phase 3 docs/API_DOCS.md notes: include a field-name mapping
   table (frontend name -> SQL column -> ML input -> API name) and
   a status-mapping table (frontend available/claimed/
   pickup_scheduled/picked_up/completed/expired and SQL statuses
   vs API statuses).
 Checklist:
 - [x] POST /api/donations (DONOR only) with all donation fields
 - [x] GET /api/donations with category, status, food type, minimum quantity, and location filters (Haversine, sorted by distance)
 - [x] GET /api/donations/{id}, PUT /api/donations/{id}, PATCH /api/donations/{id}/cancel
 - [x] Validate quantity > 0, deadline in future and after preparation time, owner-only edit/cancel, edit blocked past LISTED, cancel blocked after pickup
 - [x] Add rule-based urgency_score based on time left before deadline
 - [x] Seed a few sample donations
 - [x] Tests: validation, ownership, cancel rules, filters

PHASE 4 - NGO requests
 - POST /api/requests (NGO only): category, food type, quantity
   needed, needed-by time, notes.
 - GET /api/requests (NGO sees own, ADMIN sees all).
 - ADD the missing endpoints: PUT /api/requests/{id} and
   PATCH /api/requests/{id}/cancel, owner only.
 - Tests: role checks, validation, ownership.
 FRONTEND CONTRACT (decided after reading frontend and database/):
 - Purpose: Phase 4 requests are open NGO food-need requests used
   for Phase 5 rule-based matching.
 - Request body fields (snake_case, reusing Phase 3 enums):
   food_category (required: COOKED_MEALS, PRODUCE, BAKERY, DAIRY,
   PACKAGED, OTHER; case-insensitive), food_type (required: VEG,
   NON_VEG; accepts "non-veg"), quantity_needed (required float >
   0), unit (required: kg, meals, packets, boxes, liters; accepts
   "litres" alias), needed_by (required ISO datetime, must be in
   the future), notes (optional, max 500 chars), latitude (optional
   -90..90), longitude (optional -180..180; lat & lng must be sent
   together).
 - Auto/read-only response fields: id, ngo_id, ngo_name, status,
   created_at, updated_at.
 - Location rule: use request latitude/longitude if provided;
   otherwise copy the NGO user's profile latitude/longitude; if
   neither exists, store null/null (allowed).
 - Statuses: OPEN, MATCHED, FULFILLED, CANCELLED, EXPIRED (an OPEN
   request past needed_by is shown as EXPIRED).
 - Permissions & rules: POST (NGO only); GET (NGO sees own, ADMIN
   sees all, DONOR gets 403); PUT /api/requests/{id} (owner NGO
   only, partial updates allowed, extra="forbid", editable only
   while OPEN and not EXPIRED -> 409 otherwise); PATCH
   /api/requests/{id}/cancel (owner NGO only, allowed when OPEN or
   MATCHED, blocked with 409 when FULFILLED, CANCELLED, or EXPIRED).
 - Timezone rule: same as Phase 3 (naive datetimes = IST UTC+5:30;
   always store and return UTC ISO-8601 ending in Z).
 - Filters on GET /api/requests: status, category, food_type,
   min_quantity, needed_within_hours, search (notes & ngo_name).
 - Unverified NGO setting: add REQUIRE_VERIFIED_NGO=false in
   .env.example / config. When false (default until Phase 8), allow
   unverified NGOs to create requests. When true, an NGO with
   verified=false gets 403 "Your NGO account must be verified by an
   admin before creating requests." Document in API_DOCS.md that
   this setting will be switched to true after Phase 8.
 - Frontend notes for docs/API_DOCS.md:
   1. Frontend has NO request-creation form yet; teammate must add
      one with fields: food_category, food_type, quantity_needed,
      unit, needed_by, notes, optional latitude/longitude.
   2. Existing NGORequests.jsx claim cards (donationId, donorName,
      pending/approved/rejected) map to Phase 5 matches, NOT Phase
      4 requests.
   3. Include a field-name mapping notes section in API_DOCS.md.
 - Database teammate note: add a requests table with columns: id,
   ngo_id (FK -> users.id), food_category, food_type,
   quantity_needed decimal(10,2), unit (kg, meals, packets, boxes,
   liters), needed_by datetime, notes varchar(500) NULL, latitude
   decimal(9,6) NULL, longitude decimal(9,6) NULL, status (OPEN,
   MATCHED, FULFILLED, CANCELLED, EXPIRED), created_at, updated_at.
 Checklist:
 - [x] POST /api/requests (NGO only): category, food type, quantity needed, needed-by time, notes
 - [x] GET /api/requests (NGO sees own, ADMIN sees all)
 - [x] PUT /api/requests/{id} and PATCH /api/requests/{id}/cancel (owner only)
 - [x] Tests: role checks, validation, ownership
 - [x] REQUIRE_VERIFIED_NGO setting (default false in .env.example / config; blocks unverified NGO with 403 when true)
 - [x] Tests for both REQUIRE_VERIFIED_NGO=false and REQUIRE_VERIFIED_NGO=true
 - [x] Update docs/API_DOCS.md with Phase 4 endpoints, field-name mapping notes, frontend/DB notes, and REQUIRE_VERIFIED_NGO note

PHASE 5 - Rule-based matching and match management
 - services/matching_service.py, kept separate. Score each
   donation/request pair with clear weights: category match, food
   type match, quantity fit, distance, pickup deadline, and NGO
   requirements. Return a ranked list, each with a score and
   readable reasons. Weights are constants at the top of the file.
 - GET /api/matches/recommended: NGOs get recommended donations,
   donors get suitable NGOs for their donations.
 - PATCH /api/matches/{id}/accept and /reject (NGO only, owner
   only). Prevent duplicate acceptance, check the donation is
   still available, and handle two NGOs accepting at the same time.
 - Match statuses: PENDING, ACCEPTED, REJECTED. On reject, the
   donation returns to LISTED (ask me to confirm this rule).
 - Tests: scoring examples, ranking order, duplicate acceptance,
   expired donation, permissions.
 FRONTEND CONTRACT (decided after reading frontend, database/, ml/):
 - Stored matches: GET /api/matches/recommended scores eligible
   active pairs (LISTED/MATCHED non-expired donations <-> OPEN
   non-expired requests) and stores PENDING match records in
   MatchRepository. Repeated calls UPDATE the existing PENDING
   match for the same (donation_id, request_id) pair — never
   create duplicates.
 - Direct claim endpoint: POST /api/matches/claim/{donation_id}
   (NGO only) lets an NGO claim an available donation without a
   Phase 4 request (creates a match with request_id=null and
   accepts it atomically). Supports the frontend's existing Claim
   button.
 - Match object fields (snake_case, UTC Z timestamps): id,
   donation_id, request_id (nullable), ngo_id, donor_id,
   rule_score, ml_urgency (high/medium/low or null),
   ml_probability (0-1 or null), ml_probabilities (dict or null),
   ml_available (bool), final_score, reasons (list naming source:
   "Rule-based: ..." vs "ML-predicted urgency: ..."), distance_km
   (nullable), status, created_at, updated_at.
 - Match statuses: PENDING, ACCEPTED, REJECTED, CANCELLED, EXPIRED.
 - Scoring weights (constants at top of matching_service.py):
   Rule-based (rule_score 0-100): WEIGHT_CATEGORY=25,
   WEIGHT_FOOD_TYPE=20, WEIGHT_QUANTITY=20, WEIGHT_DISTANCE=15,
   WEIGHT_DEADLINE=10, WEIGHT_REQUIREMENTS=10.
   Combined blend (final_score 0-100): FINAL_RULE_WEIGHT=0.75,
   FINAL_ML_WEIGHT=0.25, ML_URGENCY_POINTS={high:100, medium:60,
   low:20}.
 - ML integration boundary (Rule 9 unchanged): matching_service.py
   calls PredictionService.predict_urgency with the 5 inputs
   (food_category lowercased, quantity, hours_until_expiry,
   distance_km, pickup_hour). Do NOT import ml/, do NOT load any
   model file, do NOT write an adapter, do NOT install packages,
   and do NOT touch requirements.txt. While the placeholder
   returns "not available yet", set ml_urgency/ml_probability/
   ml_probabilities to null, ml_available=false, explain in
   reasons, and set final_score=rule_score. Never invent a
   prediction. Document exact steps for the ML teammate in
   docs/ML_INTEGRATION.md.
 - Missing coordinates: distance_km=null, award neutral half-points
   (WEIGHT_DISTANCE / 2 = 7.5) in rule_score, skip ML (null fields,
   ml_available=false, reason explains missing distance_km).
 - Donation & request status rules:
   - Donation stays LISTED while its matches are PENDING, becomes
     ACCEPTED only when a match is accepted (or directly claimed),
     and stays LISTED on reject.
   - On accept (PATCH /api/matches/{id}/accept or direct claim):
     match -> ACCEPTED, donation -> ACCEPTED, linked request (if
     any) -> MATCHED, competing PENDING matches for that donation
     -> REJECTED. Guard the check-and-update with a shared
     threading.RLock() so simultaneous accepts return one 200 and
     one 409.
   - On reject (PATCH /api/matches/{id}/reject): match -> REJECTED;
     donation stays LISTED (no change); linked request returns to
     OPEN (if MATCHED).
 - Unverified NGOs: reuse REQUIRE_VERIFIED_NGO from Phase 4 for
   both accept and direct claim (403 when true and verified=false).
 - Tests must mock PredictionService (one case returning a label,
   one case unavailable/fallback), plus concurrent accepts, duplicate
   acceptance, expired donation, missing coords, and permissions.
 - Frontend & DB notes for docs/API_DOCS.md: wire Claim button to
   POST /api/matches/claim/{donation_id}; map NGORequests.jsx claim
   cards to matches; display rule_score vs ml_urgency/final_score;
   DB teammate upgrades claims -> matches table (drop UNIQUE on
   donation_id if keeping history, enforce 1 active ACCEPTED match
   per donation).
 Checklist:
 - [x] Separate services/matching_service.py with top-level weight constants, rule-based scoring, and readable reasons
 - [x] GET /api/matches/recommended (recommended donations for NGOs, suitable NGOs for donors)
 - [x] PATCH /api/matches/{id}/accept and /reject (NGO only, owner only, prevent duplicate acceptance, check availability, handle simultaneous accepts)
 - [x] Match statuses: PENDING, ACCEPTED, REJECTED (donation stays LISTED while PENDING and on reject; becomes ACCEPTED only on accept/claim)
 - [x] Tests: scoring examples, ranking order, duplicate acceptance, expired donation, permissions
 - [x] POST /api/matches/claim/{donation_id} direct claim and no-duplicate upsert on repeated recommended calls
 - [x] Mocked PredictionService tests (label returned + unavailable fallback) and concurrent accept test
 - [x] Add docs/ML_INTEGRATION.md and update docs/API_DOCS.md with Phase 5 endpoints and team notes

PHASE 6 - Donation tracking
 - Status flow: LISTED -> MATCHED -> ACCEPTED -> PICKED_UP ->
   IN_TRANSIT -> DELIVERED -> COMPLETED, plus CANCELLED and
   REJECTED where appropriate.
 - One transitions table in the service. Reject invalid jumps and
   going backwards with 400 or 409.
 - POST /api/tracking/{match_id} to update status, and GET
   /api/tracking/{match_id} for status plus history with
   timestamps and who changed it. Define who may do each step
   (for example the NGO marks PICKED_UP) and show me the table.
 - Tests: every valid transition, invalid transitions, permissions.
 FRONTEND CONTRACT (decided after reading frontend and database/):
 - Single transitions table in app/services/tracking_service.py:
   - ACCEPTED -> PICKED_UP: owner NGO or ADMIN
   - ACCEPTED -> CANCELLED: owner NGO, owner DONOR, or ADMIN
   - PICKED_UP -> IN_TRANSIT: owner NGO or ADMIN
   - IN_TRANSIT -> DELIVERED: owner NGO or ADMIN
   - DELIVERED -> COMPLETED: owner NGO, owner DONOR, or ADMIN
   - COMPLETED / CANCELLED: terminal (no further changes -> 409)
   - PENDING / REJECTED / EXPIRED matches: not trackable (-> 409)
   Invalid jumps, backwards moves, and terminal updates return 409.
   Unknown status values return 422. Wrong role/non-participant -> 403.
 - Tracking keyed by match_id (initial ACCEPTED history entry is
   recorded automatically when a match is accepted or directly claimed):
   - POST /api/tracking/{match_id} body (extra="forbid"):
     {status (case-insensitive), note (optional, max 500 chars)}.
   - GET /api/tracking/{match_id} (owner NGO, owner DONOR, or ADMIN):
     returns match_id, donation_id, request_id, current_status,
     donation_status, allowed_next_statuses, and history list
     (id, match_id, from_status, to_status, changed_by_id,
     changed_by_role, changed_by_name, note, timestamp UTC Z).
 - Status ownership across records:
   - match.status stays ACCEPTED (or CANCELLED on cancel).
   - donation.status and tracking current_status carry PICKED_UP,
     IN_TRANSIT, DELIVERED, COMPLETED.
   - Linked request (if any) becomes FULFILLED when COMPLETED.
 - Cancel rules at ACCEPTED (both recorded in tracking history):
   - NGO cancels at ACCEPTED: match -> CANCELLED, linked request ->
     OPEN (if MATCHED), donation -> returns to LISTED so another
     NGO can take it.
   - Donor cancels at ACCEPTED (via tracking OR Phase 3 PATCH
     /api/donations/{id}/cancel): match -> CANCELLED, linked
     request -> OPEN (if MATCHED), donation -> CANCELLED.
   - Admin cancels at ACCEPTED: match -> CANCELLED, linked request
     -> OPEN (if MATCHED), donation -> CANCELLED.
   - Phase 3 cancel rules remain enforced (blocked after PICKED_UP).
 - Frontend & DB notes for docs/API_DOCS.md:
   - Frontend's pickup_scheduled step maps to ACCEPTED.
   - Frontend must add IN_TRANSIT and DELIVERED steps/buttons and
     pass match_id (not donation_id) to /api/tracking/{match_id}.
   - DB teammate adds tracking_history table (id, match_id,
     from_status, to_status, changed_by_id, changed_by_role,
     changed_by_name, note, timestamp) replacing flat timestamps
     on claims.
 Checklist:
 - [x] Status flow: LISTED -> MATCHED -> ACCEPTED -> PICKED_UP -> IN_TRANSIT -> DELIVERED -> COMPLETED, plus CANCELLED and REJECTED
 - [x] Single transitions table in the service rejecting invalid jumps and backwards moves with 400 or 409
 - [x] POST /api/tracking/{match_id} and GET /api/tracking/{match_id} with status history (timestamps and actor), plus step permission table shown for review
 - [x] Tests: every valid transition, invalid transitions, permissions
 - [x] Tests: every invalid jump, going backwards, terminal states, NGO vs donor cancel at ACCEPTED, and Phase 3 cancel blocked after PICKED_UP
 - [x] Update docs/API_DOCS.md with Phase 6 endpoints, pickup_scheduled -> ACCEPTED note, transition table, and DB tracking_history schema

PHASE 7 - Notifications
 - A notification service called by other services (match found,
   accepted, rejected, status changed, deadline near).
 - GET /api/notifications (own only), PATCH
   /api/notifications/{id}/read (owner only).
 - Tests: created on events, own-only access, mark as read.
 FRONTEND CONTRACT (decided after reading frontend and database/):
 - Notification object (snake_case, UTC Z timestamps; internal
   dedupe_key is NOT returned): id, user_id, type, title, message,
   donation_id (nullable), match_id (nullable), request_id
   (nullable), is_read, created_at.
 - Privacy rule: notification messages must NEVER contain secrets,
   passwords, or other users' private contact details (phone/email).
 - Notification types, triggers & recipients (NEVER notify the user
   who performed the action):
   - MATCH_FOUND: new PENDING match created in /api/matches/
     recommended -> NGO only (not donor; never on refresh updates).
   - MATCH_ACCEPTED: accept or direct claim -> DONOR only (no
     confirmation to the NGO that clicked Accept/Claim).
   - MATCH_REJECTED: manual reject by NGO -> DONOR only; competing
     match auto-rejected when another NGO accepts -> competing NGO.
   - STATUS_CHANGED: POST /api/tracking/{match_id} -> the other
     party (NGO acted -> DONOR; DONOR acted -> NGO; ADMIN -> both).
   - DONATION_CANCELLED: Phase 3 donor cancel on ACCEPTED donation
     -> assigned NGO only.
   - REQUEST_CANCELLED: Phase 4 NGO cancel on request linked to
     active PENDING/MATCHED match -> matching DONOR(s) only.
   - DEADLINE_NEAR: computed on GET /api/notifications with
     DEADLINE_NEAR_HOURS=3 (no scheduler) for active LISTED/
     ACCEPTED donations within 3h; deduplicated with internal
     dedupe_key (deadline_near:{donation_id}:{user_id}).
 - Endpoints:
   - GET /api/notifications (own only, optional ?unread_only=true):
     returns {unread_count, notifications: [...]}.
   - PATCH /api/notifications/{id}/read (owner only; 403 non-owner,
     404 missing).
   - PATCH /api/notifications/read-all (extra endpoint beyond the
     original task list, matching DashboardHeader.jsx "Mark all
     read"): marks all own unread notifications read.
 - Integration pattern: inject optional NotificationService=None
   into DonationService, RequestService, MatchingService, and
   TrackingService so earlier tests keep passing untouched.
 - Frontend & DB notes for docs/API_DOCS.md:
   - Map message -> detail, is_read -> !unread, use unread_count
     for the bell indicator, wire single read & "Mark all read".
   - Document PATCH /api/notifications/read-all as an extra
     endpoint beyond the original task list.
   - DB teammate adds notifications table (id, user_id, type,
     title, message, donation_id, match_id, request_id, is_read,
     dedupe_key UNIQUE, created_at).
 Checklist:
 - [x] Notification service called by other services (match found, accepted, rejected, status changed, deadline near)
 - [x] GET /api/notifications (own only)
 - [x] PATCH /api/notifications/{id}/read (owner only)
 - [x] Tests: created on events, own-only access, mark as read
 - [x] PATCH /api/notifications/read-all (extra endpoint) and DEADLINE_NEAR on-fetch check (3h, internal dedupe_key)
 - [x] Tests: no duplicate MATCH_FOUND, no duplicate DEADLINE_NEAR, unread_only filter, unread_count, read-all, no self-notifications, earlier tests untouched
 - [x] Update docs/API_DOCS.md with Phase 7 endpoints, message -> detail / is_read -> !unread mapping, read-all note, and DB notifications schema

PHASE 8 - Admin
 - GET /api/admin/dashboard: platform totals and counts by status.
   Use real counts only.
 - ADD the missing endpoints: GET /api/admin/users, PATCH
   /api/admin/users/{id}/verify, GET /api/admin/donations, GET
   /api/admin/matches.
 - Tests: admin-only, non-admin gets 403.
 FRONTEND CONTRACT (decided after reading frontend and database/):
 - Access: ALL Phase 8 endpoints are ADMIN only (401 unauthenticated,
   403 for DONOR and NGO). Standard {success, message, data} envelope,
   snake_case, UTC Z timestamps, never return password/password_hash.
 - GET /api/admin/dashboard (real live counts only, no fake charts):
   total_users, total_donors, total_ngos, total_admins,
   pending_verification_ngos, verified_ngos, total_donations,
   donations_by_status (effective status), total_requests,
   requests_by_status (effective status), total_matches,
   matches_by_status, total_notifications, unread_notifications.
 - GET /api/admin/users: returns UserResponse list. Optional filters:
   role (DONOR|NGO|ADMIN), verified (true|false), status
   (ACTIVE|PENDING_VERIFICATION|REJECTED), search (name, email,
   organization_name, case-insensitive).
 - PATCH /api/admin/users/{id}/verify: accepts optional body
   {"action": "verify" | "reject"} (defaults to "verify").
   - 404 if user missing; 409 if target user is not an NGO.
   - "verify" sets verified=true, status=ACTIVE.
   - "reject" sets verified=false, status=REJECTED (add REJECTED to
     UserStatus). A rejected NGO behaves like an unverified NGO when
     REQUIRE_VERIFIED_NGO=true (403 on requests, accept, claim).
 - GET /api/admin/donations: returns all donations (effective status,
   UTC Z). Optional filters: status, category, food_type, donor_id,
   search (food_name, donor_name, area, pickup_address).
 - GET /api/admin/matches: returns all matches. Optional filters:
   status, donation_id, ngo_id, donor_id.
 - Suspend/Activate is intentionally LEFT OUT of Phase 8; document it
   in docs/API_DOCS.md as a possible later addition.
 - REQUIRE_VERIFIED_NGO: keep the default false in .env.example.
   Document in docs/API_DOCS.md that it should be set to true in .env
   for the final demo after admin verification works.
 - Compatibility: all 81 earlier tests must keep passing untouched.
   Do not edit earlier tests unless truly required (and say if done).
 - Frontend & DB notes for docs/API_DOCS.md:
   - Frontend (AdminDashboard.jsx): map joinedAt <- created_at,
     organizationName <- organization_name, lowercase role/status for
     StatusBadge; wire KPI cards to /api/admin/dashboard (keep/label
     demo monthly chart separately); wire Verify NGO (and optional
     Reject NGO) to PATCH /api/admin/users/{id}/verify; add a Matches
     tab calling /api/admin/matches; note city & claimedBy are not on
     UserResponse/DonationResponse yet.
   - DB teammate (foodloop_db.sql): map ngo_profiles.verification_status
     (pending/verified/rejected) <-> (verified, status), note optional
     verified_by/verified_at for future MySQL repo, and note
     users.is_active (Suspend/Activate) is not exposed yet.
 Checklist:
 - [x] GET /api/admin/dashboard with real platform totals and counts by status
 - [x] GET /api/admin/users and PATCH /api/admin/users/{id}/verify
 - [x] GET /api/admin/donations and GET /api/admin/matches
 - [x] Tests: admin-only, non-admin gets 403
 - [x] Add REJECTED to UserStatus, support verify/reject actions (default verify), keep REQUIRE_VERIFIED_NGO=false in .env.example
 - [x] Tests: filters, verify/reject rules (404/409), rejected NGO blocked when REQUIRE_VERIFIED_NGO=true, full flow (blocked -> admin verifies -> can create requests), all 81 earlier tests untouched
 - [x] Update docs/API_DOCS.md with Phase 8 endpoints, Suspend/Activate later note, REQUIRE_VERIFIED_NGO final-demo note, and frontend/DB mapping notes

PHASE 9 - Finish
 - Complete pytest suite and a Postman collection (JSON file) with
   example requests for every endpoint and the error cases.
 - docs/API_DOCS.md with example request and response JSON for
   every endpoint, and auth instructions for the frontend dev.
 - docs/DATA_MODEL.md with the fields and relationships the APIs
   expect, for the MySQL teammate.
 - docs/MYSQL_MIGRATION.md explaining how to replace the in-memory
   repositories.
 - README.md with setup and run steps, and a final requirements.txt.
 Checklist:
 - [x] Complete pytest suite
 - [x] Postman collection (JSON file) with example requests for every endpoint and error cases
 - [x] docs/API_DOCS.md with example request/response JSON for every endpoint and auth instructions for the frontend dev
 - [x] docs/DATA_MODEL.md with fields and relationships the APIs expect, for the MySQL teammate
 - [x] docs/MYSQL_MIGRATION.md explaining how to replace the in-memory repositories
 - [x] README.md with setup and run steps, and final requirements.txt

=== START ===
Do nothing until I say "start phase N". At the start of every
phase, re-read this whole file.