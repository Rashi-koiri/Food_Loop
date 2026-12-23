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
