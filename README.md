# Ethio Sub Market

Marketplace and transparency index for AI subscriptions (ChatGPT, Claude, Copilot, Gemini) in Ethiopia. It aggregates offers from public Telegram channels and direct seller submissions, normalizes ETB/USD pricing against official rates, flags risky listings, and tracks how long subscriptions actually last.

## Live Deployment

- **Web app:** [ai-commerce-bay.vercel.app](https://ai-commerce-bay.vercel.app)
- **API health:** [ai-commerce-at4t.onrender.com/health](https://ai-commerce-at4t.onrender.com/health)

---

## Repository Structure

```text
ethio-sub-market/
├── backend/                     # FastAPI REST API, parser, scoring engine, & Telethon worker
│   ├── app/
│   │   ├── config.py            # Environment configuration & official USD benchmarks
│   │   ├── db.py                # Dual SQLite (local/test) & Neon Postgres (production) layer
│   │   ├── ingest.py            # Multi-offer ingestion & group-based deduplication
│   │   ├── main.py              # FastAPI routes, auth, claims, admin, & rate limiting
│   │   ├── parser.py            # Regex parser (ETB/USD, durations, warranty, catalogs)
│   │   ├── schemas.py           # Pydantic request/response models
│   │   ├── scoring.py           # Trust score, risk flags, & scam-check logic
│   │   └── security.py          # PBKDF2 passwords, JWT tokens, & rate limiter
│   ├── data/
│   │   └── sample_posts.json    # Sample Telegram posts for testing/seeding
│   ├── tests/                   # Pytest suite & anonymized real-post fixtures
│   ├── worker/
│   │   └── telegram_ingest.py   # Telethon scraper (local session or StringSession)
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── requirements-dev.txt
│   └── requirements-worker.txt
├── frontend/                    # Next.js (App Router, Tailwind CSS, light-mode UI)
│   ├── app/
│   │   ├── page.tsx             # Home catalog, search, filters, featured offers, & trust guide
│   │   ├── listings/[id]/       # Listing detail & buyer longevity report form
│   │   ├── sellers/[handle]/    # Public seller profile & delivery ratio stats
│   │   ├── price-index/         # Min / median / max ETB benchmarks vs official pricing
│   │   ├── scam-check/          # Instant Telegram post risk analyzer
│   │   ├── seller/              # Seller login, listing submission, & t.me handle claim
│   │   └── admin/               # Admin moderation, sample import, & raw post import
│   ├── components/              # Navbar, Footer, ListingCard, ProductLogo, Reveal
│   └── lib/                     # Typed API client & TypeScript interfaces
├── .github/workflows/
│   └── telegram-ingest.yml      # Scheduled 4-hour Telegram ingestion job
└── render.yaml                  # Render deployment blueprint
```

---

## Core Features

- **Multi-Offer Telegram Parser:** Extracts ChatGPT, Claude, Copilot, and Gemini plans from single posts or multi-line catalogs, handles ETB (`ETB`, `birr`, `br`, `ብር`) and USD (`USD`, `$`, `dollars`, excluding `USDT`), strips markdown and struck-out prices (`~~5.00 USD~~ -> 4.00 USD`), and parses durations, warranties, and account types (`own_account`, `provided_account`, `shared_account`).
- **Smart Deduplication:** Groups reposts by channel, normalized title, account type, and duration; refreshes timestamps on identical prices and automatically expires older prices when a seller updates their rate.
- **Scam Check & Trust Scoring:** Benchmarks monthly ETB cost against official USD pricing, flags unrealistic claims (`PRICE_FAR_BELOW_MARKET`, `LONG_DURATION`, `SHARED_ACCOUNT`, `PROVIDED_ACCOUNT`, `OFTEN_FAILS_EARLY`), and factors in buyer longevity reports.
- **Seller Portal & Automated Handle Claims:** Sellers can register, submit listings for admin approval, and verify ownership of their Telegram handle either via admin confirmation or automatically by placing a `SUBTRUST-...` code in their public `t.me` bio.
- **Rate Limiting:** Sliding-window IP rate limits on registration, login, buyer reports, scam checks, and claim verification.

---

## Tech Stack

- **Backend:** Python 3.10+, FastAPI, Uvicorn, Pydantic, PyJWT, `psycopg` (Neon Postgres) / SQLite
- **Worker:** Telethon
- **Frontend:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS
- **Testing:** `pytest`

---

## Local Development

### 1. Backend
```bash
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-dev.txt
cp .env.example .env
# Edit .env and set JWT_SECRET and ADMIN_TOKEN (leave DATABASE_URL empty for local SQLite)
.venv/bin/python -m uvicorn app.main:app --reload
```
- API: `http://127.0.0.1:8000`
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`

### 2. Frontend
```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```
- Web App: `http://localhost:3000`

### 3. Run Tests & Build Checks
```bash
# Backend tests
cd backend && .venv/bin/python -m pytest -q

# Frontend typecheck & production build
cd frontend && npm run build
```

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | Neon Postgres connection string (leave empty for local SQLite) | `""` |
| `DB_PATH` | SQLite file path when `DATABASE_URL` is unset | `data/market.db` |
| `JWT_SECRET` | Secret key for signing seller JWT tokens | dev default |
| `ADMIN_TOKEN` | Token required in `X-Admin-Token` header for `/admin/*` | `admin-dev-token` |
| `USD_RATE_ETB` | Exchange rate used to convert USD offers to ETB | `150` |
| `LISTING_MAX_AGE_DAYS` | Days before live Telegram offers expire | `30` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `*` |
| `TELEGRAM_API_ID` | Telegram API ID for `worker/telegram_ingest.py` | — |
| `TELEGRAM_API_HASH` | Telegram API hash for `worker/telegram_ingest.py` | — |
| `TELEGRAM_SESSION` | Telethon `StringSession` for headless CI ingestion | — |
| `TELEGRAM_CHANNELS` | Comma-separated public channel usernames | — |

### Frontend (`frontend/.env.local`)
| Variable | Description | Default |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of the FastAPI backend | `http://127.0.0.1:8000` |

---

## API Overview

| Area | Endpoints |
|---|---|
| **System** | `GET /health` |
| **Auth** | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| **Listings** | `GET /listings` (supports `product`, `offer_type`, `payment`, `q`, `sort`, `limit`, `offset`), `GET /listings/{id}`, `POST /listings`, `GET /my/listings`, `DELETE /listings/{id}` |
| **Sellers & Claims** | `GET /sellers/{handle}`, `POST /claims`, `POST /claims/verify` |
| **Buyer Tools** | `POST /reports`, `POST /scam-check`, `GET /stats/price-index` |
| **Admin (`X-Admin-Token`)** | `GET /admin/listings`, `POST /admin/listings/{id}/approve\|reject`, `POST /admin/sellers/{handle}/verify`, `POST /admin/claims/{handle}/confirm`, `POST /admin/import`, `POST /admin/import-sample`, `POST /admin/expire` |

---

## Deployment

### 1. Database (Neon Postgres)
Create a database on [Neon](https://neon.tech) and copy its connection string (`postgresql://...?sslmode=require`). Tables and indexes are created automatically on app startup.

### 2. Backend (Render)
- **Root Directory:** `backend` (or keep root and use `--app-dir backend`)
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Environment Variables:** `DATABASE_URL`, `JWT_SECRET`, `ADMIN_TOKEN`, `USD_RATE_ETB`, and `CORS_ORIGINS` (set to your Vercel URL).

### 3. Frontend (Vercel)
- **Root Directory:** `frontend`
- **Environment Variable:** `NEXT_PUBLIC_API_URL=https://your-render-backend-url`

### 4. Automated Telegram Ingestion (GitHub Actions)
1. Generate a Telethon session string locally:
   ```bash
   cd backend
   .venv/bin/python -m pip install -r requirements-worker.txt
   .venv/bin/python -m worker.telegram_ingest --print-session
   ```
2. Add GitHub repository secrets: `DATABASE_URL`, `TELEGRAM_API_ID`, `TELEGRAM_API_HASH`, `TELEGRAM_SESSION`, and `TELEGRAM_CHANNELS`.
3. [`.github/workflows/telegram-ingest.yml`](.github/workflows/telegram-ingest.yml) runs automatically every 4 hours and can also be triggered manually from the **Actions** tab.
