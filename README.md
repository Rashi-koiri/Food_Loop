<div align="center">

# 🥗 FoodLoop
### Intelligent Surplus Food Redistribution & Rescue Logistics Platform

[![Frontend](https://img.shields.io/badge/Frontend-React%2019%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=111827)](./frontend)
[![Styling](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](./frontend)
[![Backend](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)](./backend)
[![Database](https://img.shields.io/badge/Database-MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](#-database-schema)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](./backend/requirements.txt)
[![License](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](#-license)

<p>
  <strong>Connecting surplus food donors with verified NGOs in real time — before good food goes to waste.</strong>
</p>

[Features](#-key-features) •
[Architecture](#%EF%B8%8F-system-architecture--workflow) •
[Database](#-database-schema) •
[API Reference](#-api-endpoints) •
[Quick Start](#-quick-start-guide)

</div>

---

> **FoodLoop** is an end-to-end, full-stack **Surplus Food Redistribution & Logistics Platform** powered by **React (Vite)**, **FastAPI**, and **MySQL**. Built around dedicated portals for **Donors**, **NGOs**, and **Admins**, it pairs interactive **OpenStreetMap** discovery with a **5-stage pickup tracking pipeline**, **Argon2 + JWT** security, and **AI/ML-ready analytics**.

---

## 📌 Table of Contents

- [✨ Key Features](#-key-features)
- [👥 Role-Based Capabilities](#-role-based-capabilities)
- [🏗️ System Architecture & Workflow](#%EF%B8%8F-system-architecture--workflow)
- [🗄️ Database Schema](#%EF%B8%8F-database-schema)
- [🔌 API Endpoints](#-api-endpoints)
- [📁 Project Directory Structure](#-project-directory-structure)
- [🚀 Quick Start Guide](#-quick-start-guide)
- [🧪 Demo Accounts (Mock Mode)](#-demo-accounts-mock-mode)
- [🔀 Git & GitHub Workflow](#-git--github-workflow)

---

## ✨ Key Features

| Feature | Description |
| :--- | :--- |
| 🗺️ **Interactive Food Map** | Discover live surplus food listings and verified NGOs on **OpenStreetMap** via **React Leaflet** |
| 🔄 **5-Stage Pickup Pipeline** | Real-time lifecycle tracking: `available` → `claimed` → `pickup_scheduled` → `in_transit` → `completed` |
| 🔐 **JWT + Argon2 Security** | Stateless bearer token auth (`PyJWT`), **Argon2** password hashing (`pwdlib`), and strict role guards |
| 📊 **Analytics & AI Insights** | Interactive **Recharts** dashboards and a modular service layer ready for ML spoilage/demand models |
| ✅ **Admin NGO Verification** | Dedicated moderation console to verify NGO registrations and manage platform users |
| 🧩 **Dual-Mode Frontend** | Runs standalone in **local demo mode** or connects seamlessly to the live **FastAPI** backend |

---

## 👥 Role-Based Capabilities

| Role | What They Can Do |
| :--- | :--- |
| 🍽️ **Donor** | Post surplus food with category, quantity, expiry time & coordinates; track active pickups |
| 🤝 **NGO** | Browse & filter nearby donations on the map, claim food, and update pickup delivery stages |
| 🛡️ **Admin** | Verify or reject NGO profiles, activate/deactivate user accounts, and monitor platform metrics |

---

## 🏗️ System Architecture & Workflow

```mermaid
flowchart LR
    UI["React 19 + Vite (:5173)<br/>Tailwind v4 • Leaflet • Recharts"]
    API["FastAPI REST API (:8000)<br/>JWT Auth • Role Guards • CORS"]
    DB[("MySQL (:3306)<br/>foodloop_db")]
    ML["ML Pipeline (Scikit-Learn)<br/>Urgency Prediction (/ml/predict-urgency)"]

    UI -- "JSON + Bearer JWT" --> API
    API -- "SQLAlchemy + PyMySQL" --> DB
    API -- "Joblib Inference" --> ML
```

---

## 🗄️ Database Schema

Database: **`foodloop_db`** (`utf8mb4_unicode_ci`)

| Table | Purpose | Primary & Foreign Keys |
| :--- | :--- | :--- |
| `users` | Donors, NGOs, and Admins | `PK: id` • `UNIQUE: email` |
| `ngo_profiles` | Organization metadata & verification state | `PK: id` • `FK: user_id → users.id` • `FK: verified_by → users.id` |
| `donations` | Surplus food listings, location & expiry | `PK: id` • `FK: donor_id → users.id` |
| `claims` | NGO claims & stage timestamps | `PK: id` • `FK: donation_id → donations.id` • `FK: ngo_id → users.id` |

<details>
<summary><strong>📜 Click to expand full MySQL DDL Script</strong></summary>

```sql
CREATE DATABASE IF NOT EXISTS foodloop_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE foodloop_db;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30),
  role ENUM('donor', 'ngo', 'admin') NOT NULL DEFAULT 'donor',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE ngo_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  org_name VARCHAR(180) NOT NULL,
  registration_number VARCHAR(100),
  address VARCHAR(255) NOT NULL,
  city VARCHAR(100),
  lat DECIMAL(9, 6),
  lng DECIMAL(9, 6),
  verification_status ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
  verified_by INT NULL,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ngo_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_ngo_verified_by FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE donations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donor_id INT NOT NULL,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  food_category ENUM('cooked_meals', 'produce', 'bakery', 'dairy', 'packaged', 'other') NOT NULL DEFAULT 'other',
  quantity DECIMAL(10, 2) NOT NULL,
  unit ENUM('kg', 'meals', 'crates', 'packets', 'liters') NOT NULL DEFAULT 'meals',
  pickup_address VARCHAR(255) NOT NULL,
  lat DECIMAL(9, 6) NOT NULL,
  lng DECIMAL(9, 6) NOT NULL,
  expiry_time DATETIME NOT NULL,
  image_url VARCHAR(500),
  status ENUM('available', 'claimed', 'in_transit', 'completed', 'expired', 'cancelled') NOT NULL DEFAULT 'available',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_donations_status (status),
  INDEX idx_donations_expiry (expiry_time),
  CONSTRAINT fk_donation_donor FOREIGN KEY (donor_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE claims (
  id INT AUTO_INCREMENT PRIMARY KEY,
  donation_id INT NOT NULL UNIQUE,
  ngo_id INT NOT NULL,
  status ENUM('claimed', 'pickup_scheduled', 'in_transit', 'completed', 'cancelled') NOT NULL DEFAULT 'claimed',
  notes VARCHAR(255),
  claimed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  pickup_scheduled_at TIMESTAMP NULL,
  in_transit_at TIMESTAMP NULL,
  completed_at TIMESTAMP NULL,
  CONSTRAINT fk_claim_donation FOREIGN KEY (donation_id) REFERENCES donations(id) ON DELETE CASCADE,
  CONSTRAINT fk_claim_ngo FOREIGN KEY (ngo_id) REFERENCES users(id) ON DELETE CASCADE
);
```

</details>

---

## 🔌 API Endpoints

| Group | Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- | :--- |
| **System** | `GET` | `/health` | Public | Verify API & MySQL connectivity |
| **Auth** | `POST` | `/auth/register` | Public | Register Donor, NGO, or Admin |
| **Auth** | `POST` | `/auth/login` | Public | Authenticate & receive JWT token |
| **Auth** | `GET` | `/auth/me` | Authenticated | Get current user profile |
| **Donations** | `GET` | `/donations` | Public | List & filter surplus food donations |
| **Donations** | `GET` | `/donations/{id}` | Public | Get donation & claim details |
| **Donations** | `POST` | `/donations` | Donor / Admin | Create a new food donation |
| **Donations** | `POST` | `/donations/{id}/claim` | NGO / Admin | Claim an available donation |
| **Donations** | `PATCH` | `/donations/{id}/status` | Owner / NGO / Admin | Update pickup stage (`pickup_scheduled`, `in_transit`, `completed`, `cancelled`) |
| **NGOs** | `GET` | `/ngos/nearby` | Public | List verified NGOs |
| **NGOs** | `GET` | `/ngos/my-claims` | NGO / Admin | List claims for the logged-in NGO |
| **Admin** | `GET` | `/admin/users` | Admin | List all platform users |
| **Admin** | `PATCH` | `/admin/ngos/{user_id}/verify` | Admin | Verify or reject an NGO |
| **Admin** | `PATCH` | `/admin/users/{user_id}/toggle-active` | Admin | Activate or deactivate a user |

---

## 📁 Project Directory Structure

```text
Food_Loop/
├── 📂 frontend/                   # React 19 + Vite web application
│   ├── 📂 src/
│   │   ├── 📂 components/         # Reusable UI, charts & map components
│   │   ├── 📂 context/            # AuthContext & app state
│   │   ├── 📂 data/               # Mock datasets for local demo mode
│   │   ├── 📂 hooks/              # Custom React hooks
│   │   ├── 📂 layouts/            # Public & Dashboard layouts
│   │   ├── 📂 pages/              # Public, Donor, NGO, Admin, Map & AI Insights
│   │   ├── 📂 services/           # Centralized API client & service layer
│   │   └── 📂 utils/              # Formatting & map helpers
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
│
├── 📂 backend/                    # FastAPI REST API
│   ├── 📂 app/
│   │   ├── 📂 core/
│   │   │   └── security.py        # Argon2 hashing, JWT tokens & role guards
│   │   ├── 📂 routers/
│   │   │   ├── auth.py            # Authentication endpoints
│   │   │   ├── donations.py       # Donations & claim lifecycle endpoints
│   │   │   ├── ngos.py            # NGO discovery & claims endpoints
│   │   │   └── admin.py           # Admin user & NGO verification endpoints
│   │   ├── database.py            # SQLAlchemy engine & get_db session
│   │   ├── models.py              # ORM models
│   │   ├── schemas.py             # Pydantic schemas
│   │   └── main.py                # FastAPI app, CORS & /health
│   ├── .env                       # Local secrets (gitignored)
│   ├── .gitignore
│   └── requirements.txt
│
└── 📄 README.md
```

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** `v18+` & **npm**
- **Python** `3.10+`
- **MySQL Server** running on `localhost:3306`

### 1️⃣ Start the Backend (`http://127.0.0.1:8000`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
pip install sqlalchemy pymysql
```

Create `backend/.env` *(URL-encode special characters in your password, e.g. `@` → `%40`)*:

```env
DATABASE_URL=mysql+pymysql://root:YOUR_MYSQL_PASSWORD@localhost:3306/foodloop_db
JWT_SECRET=change-this-to-a-long-random-secret
```

Launch FastAPI:

```powershell
uvicorn app.main:app --reload --port 8000
```

- **Swagger UI:** `http://127.0.0.1:8000/docs`
- **Health Check:** `http://127.0.0.1:8000/health`

### 2️⃣ Start the Frontend (`http://localhost:5173`)

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

*(Optional)* To connect the frontend to the live FastAPI backend instead of local mock data, copy `frontend/.env.example` to `frontend/.env` and set:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK_API=false
```

---

## 🧪 Demo Accounts (Mock Mode)

When running the frontend in local demo mode, any password with **6+ characters** works:

| Role | Email |
| :--- | :--- |
| 🍽️ **Donor** | `donor@foodloop.demo` |
| 🤝 **NGO** | `ngo@foodloop.demo` |
| 🛡️ **Admin** | `admin@foodloop.demo` |

---

## 🔀 Git & GitHub Workflow

| Branch | Purpose |
| :--- | :--- |
| `main` | Stable, integrated codebase |
| `frontend-development` | React + Vite UI & services |
| `backend-development` | FastAPI + MySQL API |
| `ml-development` | ML datasets, training scripts & models |

```bash
# 1. Verify .env, .venv/, and node_modules/ are ignored
git status

# 2. Stage, commit, and push your changes
git add .
git commit -m "feat: update project module"
git push origin <branch-name>
```

---

## 📄 License

This project is open-source and available under the **MIT License**.
