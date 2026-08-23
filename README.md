# SmartBudget AI

A personal financial planning and spending insight assistant. Built as a fictional
FinTech MVP for SmartBudget Financial Services — helping students, young professionals,
and individuals track transactions, set monthly budgets, and get plain-language,
AI-generated spending insights and savings suggestions.

## Features

- **Authentication** — registration and login with hashed passwords (bcrypt) and JWT sessions.
- **Dashboard** — monthly income, expenses, remaining budget, savings, budget utilization,
  spending-by-category chart, and recent transactions.
- **Transactions** — add, categorize, view, and delete income/expense entries with full
  client- and server-side validation.
- **Budgets** — create monthly category limits, see actual spend against each, and get a
  clear "over budget" flag.
- **Spending analytics** — pandas-powered totals, category breakdowns, and month-over-month
  comparisons.
- **AI Insights** — an OpenAI-powered summary, main spending pattern, and personalized savings
  suggestions, built from a small summarized snapshot (never raw transaction data). Falls back
  to clear rule-based insights if no API key is configured or the API call fails, so the rest
  of the app keeps working.
- **Responsive UI** — usable on both desktop and mobile, with loading states, empty states,
  and clear success/error messaging throughout.

## Technology stack

| Layer      | Technology                         |
| ---------- | ----------------------------------- |
| Frontend   | React (Vite) + Tailwind CSS + Recharts |
| Backend    | FastAPI (Python)                    |
| Database   | SQLAlchemy ORM — SQLite by default, PostgreSQL-ready |
| Analytics  | Pandas                              |
| AI         | OpenAI API (with rule-based fallback) |
| Auth       | JWT (python-jose) + bcrypt (passlib) |

### A note on the database

The assignment's technical plan specifies PostgreSQL. This build uses **SQLAlchemy**, so the
exact same model and query code works against either database — only the `DATABASE_URL`
changes. By default it points at a local SQLite file (`smartbudget.db`) so the app runs
immediately with zero extra setup. To use PostgreSQL, install/run Postgres locally, create a
database, and set `DATABASE_URL` in `backend/.env` (see `backend/.env.example`).

## Project structure

```
smartbudget-ai/
  frontend/
    src/
      components/     # Layout, Alert, States, MonthPicker
      context/         # AuthContext
      pages/           # Login, Register, Dashboard, Transactions, Budgets, Insights
      services/        # api.js — axios client
      App.jsx
      main.jsx
    index.html
    package.json
    tailwind.config.js
    vite.config.js
    .env.example
  backend/
    app/
      api/             # auth, transactions, budgets, dashboard, insights routes
      models/          # SQLAlchemy models
      schemas/         # Pydantic schemas
      services/        # auth_service, ai_insights_service
      analytics/       # pandas-based analytics_service
      database.py
      main.py
    requirements.txt
    .env.example
  README.md
  .gitignore
```

## Environment variables

**Backend** (`backend/.env` — copy from `backend/.env.example`):

| Variable | Description | Required |
| --- | --- | --- |
| `DATABASE_URL` | SQLAlchemy connection string | No — defaults to SQLite |
| `JWT_SECRET_KEY` | Secret used to sign auth tokens | Recommended — has an insecure dev default |
| `OPENAI_API_KEY` | Enables real AI-generated insights | No — falls back gracefully if blank |
| `OPENAI_MODEL` | Model name for insights | No — defaults to `gpt-4o-mini` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | No — defaults to localhost:5173 |

**Frontend** (`frontend/.env` — copy from `frontend/.env.example`):

| Variable | Description | Required |
| --- | --- | --- |
| `VITE_API_URL` | Backend base URL | No — defaults to `http://localhost:8000` |

Never commit real `.env` files or API keys — only the `.env.example` files are checked in.

## Running the backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # edit values as needed
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`, with interactive docs at
`http://localhost:8000/docs`. Database tables are created automatically on first run.

## Running the frontend

```bash
cd frontend
npm install
cp .env.example .env              # edit if your backend runs elsewhere
npm run dev
```

The app will be available at `http://localhost:5173`.

## Configuring OpenAI (optional)

1. Get an API key from https://platform.openai.com.
2. Add `OPENAI_API_KEY=sk-...` to `backend/.env`.
3. Restart the backend.

Without a key, the **AI Insights** page still works — it shows clearly-labeled rule-based
insights instead of failing.

## Known limitations

- Tables are created directly from models (`Base.metadata.create_all`) rather than through
  migrations — fine for an MVP, but a tool like Alembic would be the next step for schema
  changes in a real deployment.
- JWT sessions are stateless with a 24-hour expiry; there is no refresh-token flow or
  server-side logout/blacklist yet.
- The AI Insights prompt only sends monthly aggregate figures (never individual transactions),
  which keeps the OpenAI payload small but means insights won't reference specific line items.
- No email verification or password-reset flow.

## Deploying for free

This stack splits cleanly into a static frontend and a Python API, which maps well onto free
tiers from three providers:

| Piece | Where | Why |
| --- | --- | --- |
| Frontend (Vite build) | [Vercel](https://vercel.com) or [Netlify](https://netlify.com) | Generous free tier for static SPAs, auto-deploys from GitHub, zero config for Vite. |
| Backend (FastAPI) | [Render](https://render.com) free Web Service | Runs any Python app from a GitHub repo for free (spins down after ~15 min idle; cold start on the next request). |
| Database | [Neon](https://neon.tech) free Postgres | Serverless Postgres with a generous free tier and a connection string that drops straight into `DATABASE_URL` — no code changes needed since this project already uses SQLAlchemy. |

Steps:

1. **Push this repo to GitHub** (a private repo works fine on all three platforms).
2. **Database — Neon**: create a free project, copy the connection string it gives you
   (starts with `postgresql://...`).
3. **Backend — Render**: New → Web Service → point at your repo with root directory
   `backend`. Build command `pip install -r requirements.txt`, start command
   `uvicorn app.main:app --host 0.0.0.0 --port $PORT` (already saved as `backend/Procfile`).
   Add environment variables: `DATABASE_URL` (from Neon), `JWT_SECRET_KEY` (a long random
   string), `CORS_ORIGINS` (your frontend's deployed URL, added after step 4), and optionally
   `OPENAI_API_KEY` / `OPENAI_MODEL`. `backend/runtime.txt` pins Python 3.12 so Render always
   builds against a Python version every dependency here has prebuilt wheels for.
4. **Frontend — Vercel**: New Project → point at your repo with root directory `frontend`.
   Framework preset "Vite" is auto-detected. Add environment variable `VITE_API_URL` set to
   your Render backend's URL (e.g. `https://smartbudget-api.onrender.com`).
5. Go back to Render and update `CORS_ORIGINS` to your Vercel URL (e.g.
   `https://smartbudget-ai.vercel.app`), then redeploy the backend so it accepts requests from
   the live frontend.

None of these require a credit card. The only trade-off is Render's free web service sleeps
after inactivity, so the first request after a quiet period takes 30–60 seconds to wake up.
