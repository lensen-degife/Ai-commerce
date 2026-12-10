# Ethio Sub Market: backend

API for a marketplace that gathers AI subscription offers from Telegram and seller uploads, flags risky offers, and tracks how long subscriptions really lasted.

Stack: Python 3.10+, FastAPI, SQLite (no database server needed). Telegram import uses Telethon (optional).

## 1. Setup

```bash
cd ethio-sub-market-backend
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements-dev.txt
cp .env.example .env               # Windows: copy .env.example .env
```
Edit `.env` and set `JWT_SECRET` and `ADMIN_TOKEN` to your own values.

## 2. Run

```bash
uvicorn app.main:app --reload
```
- API: http://127.0.0.1:8000
- Interactive docs (a second way to try every endpoint): http://127.0.0.1:8000/docs

The database file is created automatically at `data/market.db`. Delete it to start fresh.

## 3. Run the automated tests

```bash
pytest -q
```
Expected: `10 passed`.

## 4. Test with Insomnia

1. Start the server (step 2).
2. In Insomnia: **Import** → choose `insomnia/ethio-sub-market.insomnia.json`.
3. Open **Manage Environments** (the dropdown at the top left) and check the Base Environment values:
   - `base_url`: `http://127.0.0.1:8000`
   - `admin_token`: must match `ADMIN_TOKEN` in your `.env` (default `admin-dev-token` only if you did not set one)
   - `token`: empty for now
   - `listing_id`: `1`
4. Run the folders in order:

| Step | Request | What to check |
|---|---|---|
| 0 | **Health** | `{"status":"ok"}` |
| 2 | **Import sample Telegram posts** | `imported` around 11 (the sample file includes one non-offer post, which is skipped) |
| 3 | **All listings** | Cards with `price_per_month_etb`, `percent_of_official`, `flags`, `trust_score` |
| 3 | **Filter: Claude, own account, Telebirr, most trusted** | Only matching listings |
| 3 | **Price index** | Min, median, max per product against the official price |
| 5 | **Scam check: risky offer** | `risk: high` with reasons |
| 5 | **Scam check: reasonable offer** | `risk: low` |
| 1 | **Register seller**, then **Login** | Copy `access_token` from the response and paste it into the environment variable `token` |
| 1 | **Who am I** | Your handle (needs the token) |
| 4 | **Create listing** | `status: pending`, and it does not appear in **All listings** yet |
| 2 | **List pending listings**, then **Approve listing** | Set `listing_id` to the new listing's id first. Now it appears in **All listings** |
| 5 | **Report how long it lasted** (send it with `actual_months` 3 and `promised_months` 12 using different `reporter_id` values, at least twice) | Then **Seller profile** shows lower `delivery_ratio`, and listings from that seller get an "Often fails early" flag |
| 4 | **Start handle claim**, then admin **Confirm handle claim** | Telegram listings with your handle become linked to your account |

Common problems:
- `401 Missing bearer token`: you skipped copying `access_token` into the `token` variable.
- `401/403` on admin requests: `admin_token` in Insomnia differs from `ADMIN_TOKEN` in `.env`. Restart the server after editing `.env`.
- `409` on a report: the same `reporter_id` already reported that listing. Change `reporter_id`.
- Connection refused: the server is not running or uses a different port.

## 5. Importing real Telegram data

1. Log in at https://my.telegram.org, open **API development tools**, and create an app to get `api_id` and `api_hash`.
2. Put them in `.env`, and list 4 public channel usernames in `TELEGRAM_CHANNELS`.
3. Install and run (first run asks for a phone number and login code, so use a separate Telegram account):
```bash
pip install -r requirements-worker.txt
python -m worker.telegram_ingest
```
4. Open `GET /listings` to see results. Compare 30 parsed listings with the original posts and improve the regexes in `app/parser.py`. Anything the parser cannot read is skipped.

Run it every few hours with cron, a scheduled GitHub Action, or Windows Task Scheduler. Keep volume modest, read public channels only, and never commit `worker/*.session`. The worker has not been run against live Telegram here, so expect to adjust it.

## 6. How it works

- `app/parser.py`: extracts product, plan, months, price (birr/ETB/ብር), account type, payment methods, seller handle.
- `app/scoring.py`: price per month vs official price, flags, seller lifespan stats, trust score, scam check.
- Telegram imports go live immediately and are labeled `source: telegram`. Seller uploads start as `pending` until an admin approves them.
- Listings older than `LISTING_MAX_AGE_DAYS` (30) are hidden.
- Reports are one per `reporter_id` per listing. The frontend should generate a random id once per browser.

## 7. Endpoint summary

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| Listings | `GET /listings`, `GET /listings/{id}`, `POST /listings`, `GET /my/listings`, `DELETE /listings/{id}` |
| Sellers | `GET /sellers/{handle}`, `POST /claims` |
| Buyers | `POST /reports`, `POST /scam-check`, `GET /stats/price-index` |
| Admin (header `X-Admin-Token`) | `GET /admin/listings`, `POST /admin/listings/{id}/approve|reject`, `POST /admin/sellers/{handle}/verify`, `POST /admin/claims/{handle}/confirm`, `POST /admin/import`, `POST /admin/import-sample`, `POST /admin/expire` |

## 8. Before going public

- Set strong `JWT_SECRET` and `ADMIN_TOKEN`, and restrict `CORS_ORIGINS` to your frontend's address.
- Update `OFFICIAL_USD` in `app/config.py` and `USD_RATE_ETB` in `.env` to current values. The defaults are rough samples.
- Add HTTPS (any host puts a proxy in front), rate limiting, and proof-file upload with a size limit.
- Handle claiming is semi-manual: an admin confirms that the code appears on the seller's Telegram profile. Automate this later with a bot.
- Move from SQLite to Postgres (Supabase) if you expect more than light traffic.
- Check Ethiopian business and data-protection rules with a lawyer. The platform only links to sellers and never handles payments.
