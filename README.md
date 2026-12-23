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
    ML["ML Pipeline (Planned)<br/>Spoilage & Demand Insights"]
    UI -- "JSON + Bearer JWT" --> API
    API -- "SQLAlchemy + PyMySQL" --> DB
    API -. "Model Inference" .-> ML
```
---
