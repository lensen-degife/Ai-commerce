import hmac
import json
import secrets
import statistics
import urllib.error
import urllib.request
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Optional

import jwt
from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from . import config, db, ingest, scoring, security
from .schemas import Credentials, ImportIn, ListingIn, ReportIn, ScamCheckIn, norm_handle

SAMPLE_FILE = Path(__file__).resolve().parent.parent / "data" / "sample_posts.json"


@asynccontextmanager
async def lifespan(_app):
    db.init_db()
    yield


app = FastAPI(title="Ethio Sub Market API", version="1.0.0",
              description="Aggregates AI subscription offers, flags risky ones, tracks real subscription lifespan.",
              lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=config.CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])
bearer = HTTPBearer(auto_error=False)


# ---------- auth helpers ----------
def current_seller(creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer)) -> dict:
    if not creds:
        raise HTTPException(401, "Missing bearer token. Log in at POST /auth/login.")
    try:
        data = security.decode_token(creds.credentials)
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token. Log in again.")
    return {"id": int(data["sub"]), "handle": data["handle"]}


def require_admin(x_admin_token: Optional[str] = Header(default=None)) -> None:
    if not x_admin_token:
        raise HTTPException(401, "Missing X-Admin-Token header.")
    if not hmac.compare_digest(x_admin_token, config.ADMIN_TOKEN):
        raise HTTPException(403, "Wrong admin token.")


def cutoff_iso() -> str:
    return (datetime.now(timezone.utc) - timedelta(days=config.LISTING_MAX_AGE_DAYS)).isoformat(timespec="seconds")


# ---------- health ----------
@app.get("/health", tags=["system"])
def health():
    return {"status": "ok", "time": db.now()}


# ---------- auth ----------
@app.post("/auth/register", status_code=201, tags=["auth"],
          dependencies=[Depends(security.rate_limit("register", 10, 60))])
def register(body: Credentials):
    with db.conn() as c:
        try:
            row = c.execute(
                "INSERT INTO sellers(handle,password_hash,created_at) VALUES(?,?,?) RETURNING id",
                (body.handle, security.hash_password(body.password), db.now()),
            ).fetchone()
        except db.IntegrityError:
            raise HTTPException(409, "That handle is already registered.")
        sid = row["id"]
    return {"id": sid, "handle": body.handle, "handle_verified": False, "verified": False}


@app.post("/auth/login", tags=["auth"],
          dependencies=[Depends(security.rate_limit("login", 15, 60))])
def login(body: Credentials):
    with db.conn() as c:
        row = c.execute("SELECT * FROM sellers WHERE handle=?", (body.handle,)).fetchone()
    if not row or not security.verify_password(body.password, row["password_hash"]):
        raise HTTPException(401, "Wrong handle or password.")
    return {"access_token": security.make_token(row["id"], row["handle"]), "token_type": "bearer",
            "handle": row["handle"]}


@app.get("/auth/me", tags=["auth"])
def me(seller=Depends(current_seller)):
    with db.conn() as c:
        row = c.execute("SELECT id,handle,handle_verified,verified,created_at FROM sellers WHERE id=?",
                        (seller["id"],)).fetchone()
    if not row:
        raise HTTPException(404, "Seller not found.")
    return dict(row)


# ---------- listings ----------
@app.get("/listings", tags=["listings"])
def list_listings(product: Optional[str] = None, offer_type: Optional[str] = None,
                  payment: Optional[str] = None, source: Optional[str] = None,
                  q: Optional[str] = Query(default=None, max_length=100),
                  max_per_month: Optional[float] = Query(default=None, gt=0),
                  sort: str = Query("price_per_month", pattern="^(price_per_month|newest|trust)$"),
                  limit: int = Query(50, ge=1, le=200), offset: int = Query(0, ge=0)):
    sql, args = "SELECT * FROM listings WHERE status='live' AND posted_at>=?", [cutoff_iso()]
    for col, val in (("product", product), ("offer_type", offer_type), ("source", source)):
        if val:
            sql += f" AND {col}=?"
            args.append(val)
    with db.conn() as c:
        items = [scoring.format_listing(c, r) for r in c.execute(sql, args).fetchall()]
    if payment:
        items = [i for i in items if payment in i["payment_methods"]]
    if q and q.strip():
        needle = q.strip().lower()
        items = [
            i for i in items
            if needle in f"{i.get('title') or ''} {i['product']} {i['plan']} {i['seller_handle']}".lower()
        ]
    if max_per_month:
        items = [i for i in items if i["price_per_month_etb"] <= max_per_month]
    key = {"price_per_month": lambda i: i["price_per_month_etb"],
           "newest": lambda i: -datetime.fromisoformat(i["posted_at"]).timestamp(),
           "trust": lambda i: -i["trust_score"]}[sort]
    items.sort(key=key)
    return {"total": len(items), "limit": limit, "offset": offset, "items": items[offset:offset + limit]}


@app.get("/listings/{listing_id}", tags=["listings"])
def get_listing(listing_id: int):
    with db.conn() as c:
        row = c.execute("SELECT * FROM listings WHERE id=? AND status='live'", (listing_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Listing not found or not live.")
        return scoring.format_listing(c, row)


@app.post("/listings", status_code=201, tags=["listings"])
def create_listing(body: ListingIn, seller=Depends(current_seller)):
    with db.conn() as c:
        created = c.execute(
            "INSERT INTO listings(dedupe_key,source,channel,seller_id,seller_handle,product,plan,months,price_etb,"
            "offer_type,payment_methods,warranty_days,proof_url,status,posted_at,created_at) "
            "VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'pending',?,?) RETURNING id",
            ("seller:" + secrets.token_hex(8), "seller_upload", "seller_upload", seller["id"], seller["handle"],
             body.product, body.plan, body.months, body.price_etb, body.offer_type,
             json.dumps(body.payment_methods), body.warranty_days, body.proof_url, db.now(), db.now())).fetchone()
        row = c.execute("SELECT * FROM listings WHERE id=?", (created["id"],)).fetchone()
        return scoring.format_listing(c, row)


@app.get("/my/listings", tags=["listings"])
def my_listings(seller=Depends(current_seller)):
    with db.conn() as c:
        rows = c.execute("SELECT * FROM listings WHERE seller_id=? AND status!='removed' ORDER BY id DESC",
                         (seller["id"],)).fetchall()
        return {"items": [scoring.format_listing(c, r) for r in rows]}


@app.delete("/listings/{listing_id}", tags=["listings"])
def delete_listing(listing_id: int, seller=Depends(current_seller)):
    with db.conn() as c:
        row = c.execute("SELECT seller_id FROM listings WHERE id=?", (listing_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Listing not found.")
        if row["seller_id"] != seller["id"]:
            raise HTTPException(403, "You can only remove your own listings.")
        c.execute("UPDATE listings SET status='removed' WHERE id=?", (listing_id,))
    return {"id": listing_id, "status": "removed"}


# ---------- sellers, reports, claims ----------
@app.get("/sellers/{handle}", tags=["sellers"])
def seller_profile(handle: str):
    try:
        handle = norm_handle(handle)
    except ValueError as e:
        raise HTTPException(422, str(e))
    with db.conn() as c:
        s = c.execute("SELECT verified, handle_verified FROM sellers WHERE handle=?", (handle,)).fetchone()
        live = c.execute("SELECT COUNT(*) AS cnt FROM listings WHERE seller_handle=? AND status='live'", (handle,)).fetchone()["cnt"]
        total = c.execute("SELECT COUNT(*) AS cnt FROM listings WHERE seller_handle=?", (handle,)).fetchone()["cnt"]
        if not s and not total:
            raise HTTPException(404, "No seller or listings found for that handle.")
        return {"handle": handle, "registered": bool(s), "verified": bool(s and s["verified"]),
                "handle_verified": bool(s and s["handle_verified"]), "live_listings": live,
                "stats": scoring.seller_stats(c, handle)}


@app.post("/reports", status_code=201, tags=["reports"],
          dependencies=[Depends(security.rate_limit("reports", 10, 60))])
def create_report(body: ReportIn):
    with db.conn() as c:
        row = c.execute("SELECT seller_handle, status FROM listings WHERE id=?", (body.listing_id,)).fetchone()
        if not row or row["status"] in ("rejected", "removed"):
            raise HTTPException(404, "Listing not found.")
        try:
            c.execute("INSERT INTO reports(listing_id,seller_handle,reporter_id,promised_months,actual_months,note,created_at)"
                      " VALUES(?,?,?,?,?,?,?)",
                      (body.listing_id, row["seller_handle"], body.reporter_id, body.promised_months,
                       body.actual_months, body.note, db.now()))
        except db.IntegrityError:
            raise HTTPException(409, "You already reported this listing.")
        return {"seller_handle": row["seller_handle"], "seller_stats": scoring.seller_stats(c, row["seller_handle"])}


def _fetch_tme_html(handle: str) -> str:
    url = f"https://t.me/{handle.lstrip('@')}"
    req = urllib.request.Request(url, headers={"User-Agent": "EthioSubMarket/1.0"})
    with urllib.request.urlopen(req, timeout=5) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def _confirm_claim_in_db(c, handle: str, seller_id: int) -> int:
    c.execute("UPDATE claims SET confirmed=1 WHERE handle=?", (handle,))
    c.execute("UPDATE sellers SET handle_verified=1 WHERE id=?", (seller_id,))
    return c.execute(
        "UPDATE listings SET seller_id=? WHERE seller_handle=? AND source='telegram'",
        (seller_id, handle),
    ).rowcount


@app.post("/claims", status_code=201, tags=["sellers"])
def start_claim(seller=Depends(current_seller)):
    code = "SUBTRUST-" + secrets.token_hex(4).upper()
    with db.conn() as c:
        c.execute("INSERT INTO claims(handle,seller_id,code,created_at) VALUES(?,?,?,?) "
                  "ON CONFLICT(handle) DO UPDATE SET code=excluded.code, confirmed=0, created_at=excluded.created_at",
                  (seller["handle"], seller["id"], code, db.now()))
    return {"handle": seller["handle"], "code": code,
            "instructions": "Put this code in your Telegram channel or profile bio, then click Verify Now (or ask an admin)."}


@app.post("/claims/verify", tags=["sellers"],
          dependencies=[Depends(security.rate_limit("claims_verify", 10, 60))])
def verify_claim_auto(seller=Depends(current_seller)):
    with db.conn() as c:
        claim = c.execute("SELECT * FROM claims WHERE handle=?", (seller["handle"],)).fetchone()
        if not claim:
            raise HTTPException(404, "Start a handle claim first at POST /claims.")
    try:
        html = _fetch_tme_html(seller["handle"])
    except (urllib.error.URLError, TimeoutError, OSError):
        raise HTTPException(502, "Could not reach t.me to verify handle.")
    if claim["code"] not in html:
        raise HTTPException(400, "Verification code not found on your public t.me page yet.")
    with db.conn() as c:
        n = _confirm_claim_in_db(c, seller["handle"], claim["seller_id"])
    return {"handle": seller["handle"], "handle_verified": True, "telegram_listings_linked": n}


# ---------- tools ----------
@app.post("/scam-check", tags=["tools"],
          dependencies=[Depends(security.rate_limit("scam_check", 30, 60))])
def scam_check(body: ScamCheckIn):
    with db.conn() as c:
        return scoring.scam_check(c, body.text)


@app.get("/stats/price-index", tags=["tools"])
def price_index():
    with db.conn() as c:
        rows = [scoring.format_listing(c, r) for r in c.execute(
            "SELECT * FROM listings WHERE status='live' AND posted_at>=?", (cutoff_iso(),)).fetchall()]
    out = {}
    for product in sorted({r["product"] for r in rows}):
        vals = [r["price_per_month_etb"] for r in rows if r["product"] == product]
        out[product] = {"listings": len(vals), "min": min(vals), "median": round(statistics.median(vals)),
                        "max": max(vals), "official_monthly_etb": round(scoring.official_monthly_etb(product))}
    return {"usd_rate_etb": config.USD_RATE_ETB, "products": out}


# ---------- admin ----------
@app.get("/admin/listings", tags=["admin"], dependencies=[Depends(require_admin)])
def admin_listings(status: str = Query("pending", pattern="^(pending|live|rejected|expired|removed)$")):
    with db.conn() as c:
        rows = c.execute("SELECT * FROM listings WHERE status=? ORDER BY id DESC", (status,)).fetchall()
        return {"items": [scoring.format_listing(c, r) for r in rows]}


def _set_status(listing_id: int, status: str):
    with db.conn() as c:
        extra = ", posted_at=?" if status == "live" else ""
        args = [status] + ([db.now()] if extra else []) + [listing_id]
        n = c.execute(f"UPDATE listings SET status=?{extra} WHERE id=?", args).rowcount
    if not n:
        raise HTTPException(404, "Listing not found.")
    return {"id": listing_id, "status": status}


@app.post("/admin/listings/{listing_id}/approve", tags=["admin"], dependencies=[Depends(require_admin)])
def approve(listing_id: int):
    return _set_status(listing_id, "live")


@app.post("/admin/listings/{listing_id}/reject", tags=["admin"], dependencies=[Depends(require_admin)])
def reject(listing_id: int):
    return _set_status(listing_id, "rejected")


@app.post("/admin/sellers/{handle}/verify", tags=["admin"], dependencies=[Depends(require_admin)])
def verify_seller(handle: str):
    with db.conn() as c:
        n = c.execute("UPDATE sellers SET verified=1 WHERE handle=?", (norm_handle(handle),)).rowcount
    if not n:
        raise HTTPException(404, "Seller not registered.")
    return {"handle": norm_handle(handle), "verified": True}


@app.post("/admin/claims/{handle}/confirm", tags=["admin"], dependencies=[Depends(require_admin)])
def confirm_claim(handle: str):
    handle = norm_handle(handle)
    with db.conn() as c:
        claim = c.execute("SELECT * FROM claims WHERE handle=?", (handle,)).fetchone()
        if not claim:
            raise HTTPException(404, "No claim started for that handle.")
        n = _confirm_claim_in_db(c, handle, claim["seller_id"])
    return {"handle": handle, "handle_verified": True, "telegram_listings_linked": n}


@app.post("/admin/import", tags=["admin"], dependencies=[Depends(require_admin)])
def import_posts(body: ImportIn):
    imported = refreshed = skipped = 0
    with db.conn() as c:
        for p in body.posts:
            res = ingest.ingest_post(c, p.text, p.channel, p.message_url, p.posted_at, p.seller_handle)
            imported += res["new"]
            refreshed += res["refreshed"]
            if res["items"] == 0:
                skipped += 1
    return {"imported": imported, "refreshed": refreshed, "skipped": skipped}


@app.post("/admin/import-sample", tags=["admin"], dependencies=[Depends(require_admin)])
def import_sample():
    posts = json.loads(SAMPLE_FILE.read_text(encoding="utf-8"))
    imported = refreshed = skipped = 0
    with db.conn() as c:
        for p in posts:
            when = datetime.now(timezone.utc) - timedelta(days=p.get("days_ago", 0))
            res = ingest.ingest_post(c, p["text"], p["channel"], p.get("message_url"), when)
            imported += res["new"]
            refreshed += res["refreshed"]
            if res["items"] == 0:
                skipped += 1
    return {"imported": imported, "refreshed": refreshed, "skipped": skipped}


@app.post("/admin/expire", tags=["admin"], dependencies=[Depends(require_admin)])
def expire_old():
    with db.conn() as c:
        n = c.execute("UPDATE listings SET status='expired' WHERE status='live' AND posted_at<?",
                      (cutoff_iso(),)).rowcount
    return {"expired": n}
