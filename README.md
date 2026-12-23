| **System** | `GET /health` | Verify API & MySQL connectivity |
| **Auth** | `POST /auth/register` | Register Donor, NGO, or Admin |
| **Auth** | `POST /auth/login` | Authenticate & receive JWT token |
| **Auth** | `GET /auth/me` | Get current authenticated user |
| **Donations** | `GET /donations` | List/filter surplus food donations |
| **Donations** | `GET /donations/{id}` | Get donation & claim details |
| **Donations** | `POST /donations` | Create a new donation (Donor/Admin) |
| **Donations** | `POST /donations/{id}/claim` | Claim an available donation (NGO/Admin) |
| **Donations** | `PATCH /donations/{id}/status` | Update pickup stage (`pickup_scheduled`, `in_transit`, `completed`, `cancelled`) |
| **NGOs** | `GET /ngos/nearby` | List verified NGOs |
| **NGOs** | `GET /ngos/my-claims` | List claims for the logged-in NGO |
| **Admin** | `GET /admin/users` | List all platform users |
| **Admin** | `PATCH /admin/ngos/{user_id}/verify` | Verify or reject an NGO |
| **Admin** | `PATCH /admin/users/{user_id}/toggle-active` | Activate or deactivate a user |
- `main` — stable, integrated codebase
- `frontend-development` — React + Vite UI & services
- `backend-development` — FastAPI + MySQL API
- `ml-development` — ML datasets, training scripts & models
---
## Git & GitHub Workflow
### Branch Structure
- `main` — stable, integrated code (Frontend + Backend + ML)
- `frontend-development` — React + Vite frontend updates
- `backend-development` — FastAPI + MySQL backend updates
- `ml-development` — ML dataset, training scripts & models
### Common Commands
```bash
# Clone the repository
git clone https://github.com/Rashi-koiri/Food_Loop.git
cd Food_Loop
# Pull latest changes
git pull origin <branch-name>
# Stage, commit, and push your changes
# Check status (ensure .env, .venv/, node_modules/ are ignored)
git status
# Commit and push changes
git add .
git commit -m "feat
(backend)
: 
add
 
donations
 
and auth routes
"
git commit -m "feat
: 
update
 
project
 
module
"
git push origin <branch-name>
```
### Files Excluded from Git (`.gitignore`)
Never commit local secrets or generated folders:
- `backend/.env` & `frontend/.env`
- `backend/.venv/` & `__pycache__/`
- `frontend/node_modules/` & `frontend/dist/`
