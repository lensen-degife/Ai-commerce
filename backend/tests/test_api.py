import pytest
from fastapi.testclient import TestClient

from app import config, main as main_mod, security
from app.main import app

ADMIN = {"X-Admin-Token": "test-admin"}


@pytest.fixture()
def client(tmp_path, monkeypatch):
    security._RATE_BUCKETS.clear()
    monkeypatch.setattr(config, "DB_PATH", str(tmp_path / "test.db"))
    monkeypatch.setattr(config, "ADMIN_TOKEN", "test-admin")
    with TestClient(app) as c:
        yield c


def auth(client, handle="@new_seller", pw="password123"):
    client.post("/auth/register", json={"handle": handle, "password": pw})
    tok = client.post("/auth/login", json={"handle": handle, "password": pw}).json()["access_token"]
    return {"Authorization": f"Bearer {tok}"}


LISTING = {"product": "Claude", "plan": "Pro", "months": 1, "price_etb": 3200, "offer_type": "own_account",
           "payment_methods": ["Telebirr", "CBE Birr"], "warranty_days": 30}


def test_health(client):
    assert client.get("/health").json()["status"] == "ok"


def test_register_login_and_errors(client):
    assert client.post("/auth/register", json={"handle": "@new_seller", "password": "password123"}).status_code == 201
    assert client.post("/auth/register", json={"handle": "new_seller", "password": "password123"}).status_code == 409
    assert client.post("/auth/login", json={"handle": "@new_seller", "password": "wrongpass1"}).status_code == 401
    assert client.post("/auth/register", json={"handle": "ab", "password": "password123"}).status_code == 422
    assert client.get("/auth/me").status_code == 401
    assert client.get("/auth/me", headers=auth(client)).json()["handle"] == "@new_seller"


def test_seller_listing_flow_needs_approval(client):
    h = auth(client)
    created = client.post("/listings", json=LISTING, headers=h)
    assert created.status_code == 201 and created.json()["status"] == "pending"
    lid = created.json()["id"]
    assert client.get("/listings").json()["total"] == 0
    assert client.get("/admin/listings").status_code == 401
    assert client.get("/admin/listings", headers={"X-Admin-Token": "bad"}).status_code == 403
    assert client.post(f"/admin/listings/{lid}/approve", headers=ADMIN).json()["status"] == "live"
    assert client.get("/listings").json()["total"] == 1
    other = auth(client, "@other_seller")
    assert client.delete(f"/listings/{lid}", headers=other).status_code == 403
    assert client.delete(f"/listings/{lid}", headers=h).json()["status"] == "removed"


def test_import_sample_filters_and_flags(client):
    r = client.post("/admin/import-sample", headers=ADMIN).json()
    assert r["imported"] >= 9
    assert client.post("/admin/import-sample", headers=ADMIN).json()["imported"] == 0  # deduped
    items = client.get("/listings").json()["items"]
    assert all(i["posted_at"] for i in items)
    assert not any("Old offer" in str(i) for i in items)  # 40 days old is hidden
    cheap = next(i for i in items if i["seller_handle"] == "@abel_subs" and i["product"] == "Claude")
    codes = {f["code"] for f in cheap["flags"]}
    assert {"PRICE_FAR_BELOW_MARKET", "LONG_DURATION", "SHARED_ACCOUNT"} <= codes
    only_own = client.get("/listings", params={"offer_type": "own_account"}).json()["items"]
    assert only_own and all(i["offer_type"] == "own_account" for i in only_own)
    assert client.get("/listings", params={"payment": "CBE Birr"}).json()["total"] >= 1
    assert client.get("/listings", params={"sort": "bad"}).status_code == 422


def test_reports_update_seller_stats(client):
    client.post("/admin/import-sample", headers=ADMIN)
    lid = next(i for i in client.get("/listings").json()["items"] if i["seller_handle"] == "@abel_subs")["id"]
    for n, actual in enumerate([3, 2], start=1):
        body = {"listing_id": lid, "reporter_id": f"device-0000{n}", "promised_months": 12, "actual_months": actual}
        assert client.post("/reports", json=body).status_code == 201
    dup = {"listing_id": lid, "reporter_id": "device-00001", "promised_months": 12, "actual_months": 3}
    assert client.post("/reports", json=dup).status_code == 409
    prof = client.get("/sellers/@abel_subs").json()
    assert prof["stats"]["reports"] == 2 and prof["stats"]["delivery_ratio"] < 0.5
    item = client.get(f"/listings/{lid}").json()
    assert "OFTEN_FAILS_EARLY" in {f["code"] for f in item["flags"]}
    assert client.get("/sellers/@nobody_here").status_code == 404


def test_scam_check_and_price_index(client):
    high = client.post("/scam-check", json={"text": "ChatGPT Plus 18 months 1500 birr unlimited, pay first"}).json()
    assert high["risk"] == "high"
    low = client.post("/scam-check", json={"text": "ChatGPT Plus 1 month 3000 birr on your own account"}).json()
    assert low["risk"] == "low"
    client.post("/admin/import-sample", headers=ADMIN)
    idx = client.get("/stats/price-index").json()
    assert "Claude" in idx["products"] and idx["products"]["Claude"]["min"] <= idx["products"]["Claude"]["max"]


def test_claim_flow_links_telegram_listings(client):
    client.post("/admin/import-sample", headers=ADMIN)
    h = auth(client, "@selam_ai")
    code = client.post("/claims", headers=h).json()["code"]
    assert code.startswith("SUBTRUST-")
    r = client.post("/admin/claims/@selam_ai/confirm", headers=ADMIN).json()
    assert r["handle_verified"] and r["telegram_listings_linked"] >= 2
    assert client.post("/admin/sellers/@selam_ai/verify", headers=ADMIN).json()["verified"]
    assert client.get("/sellers/@selam_ai").json()["verified"]


def test_repost_dedupe_and_price_update(client, monkeypatch):
    monkeypatch.setattr(config, "USD_RATE_ETB", 150.0)
    posts = [
        {
            "channel": "market_et",
            "message_url": "https://t.me/market_et/1",
            "posted_at": "2026-12-01T10:00:00Z",
            "text": "ChatGPT Plus 1M Apple Pay 6.20 USD\nEmail + Password\n@helper_et",
        },
        {
            "channel": "market_et",
            "message_url": "https://t.me/market_et/2",
            "posted_at": "2026-12-02T10:00:00Z",
            "text": "Restocked! ChatGPT Plus 1M Apple Pay 4.99 USD\nEmail + Password\n@helper_et",
        },
        {
            "channel": "market_et",
            "message_url": "https://t.me/market_et/3",
            "posted_at": "2026-12-03T10:00:00Z",
            "text": "Flash sale! ChatGPT Plus 1M Apple Pay 4.99 USD\nEmail + Password\n@helper_et",
        },
    ]
    r1 = client.post("/admin/import", json={"posts": [posts[0]]}, headers=ADMIN).json()
    r2 = client.post("/admin/import", json={"posts": [posts[1]]}, headers=ADMIN).json()
    r3 = client.post("/admin/import", json={"posts": [posts[2]]}, headers=ADMIN).json()
    assert r1 == {"imported": 1, "refreshed": 0, "skipped": 0}
    assert r2 == {"imported": 1, "refreshed": 0, "skipped": 0}
    assert r3 == {"imported": 0, "refreshed": 1, "skipped": 0}

    live = client.get("/listings").json()["items"]
    assert len(live) == 1
    item = live[0]
    assert item["price_original"] == 4.99
    assert item["currency"] == "USD"
    assert item["price_etb"] == round(4.99 * 150.0)
    assert item["message_url"] == "https://t.me/market_et/3"
    assert item["seller_handle"] == "@market_et"
    assert item["contact_handle"] == "@helper_et"
    assert "PROVIDED_ACCOUNT" in {f["code"] for f in item["flags"]}


def test_catalog_post_imports_one_listing_per_tracked_line(client):
    post = {
        "channel": "stock_et",
        "message_url": "https://t.me/stock_et/10",
        "text": (
            "📦 In stock (19)\n"
            "📦 Telegram Stars · 615 Stars\n"
            "📦 Gemini Plus 6 month Link · 500.00 ETB · (188)\n"
            "📦 Gemini Plus 12 month Link · 400.00 ETB · (133)\n"
            "📦 Nord VPN 3M Link · 800.00 ETB · (13)"
        ),
    }
    res = client.post("/admin/import", json={"posts": [post]}, headers=ADMIN).json()
    assert res == {"imported": 2, "refreshed": 0, "skipped": 0}
    live = client.get("/listings").json()["items"]
    assert len(live) == 2
    assert {i["months"] for i in live} == {6, 12}
    assert {i["price_etb"] for i in live} == {500, 400}


def test_listings_search_and_pagination(client):
    client.post("/admin/import-sample", headers=ADMIN)
    res = client.get("/listings", params={"q": "copilot"}).json()
    assert res["total"] >= 1
    assert all("Copilot" in i["product"] for i in res["items"])
    page1 = client.get("/listings", params={"limit": 3, "offset": 0}).json()
    page2 = client.get("/listings", params={"limit": 3, "offset": 3}).json()
    assert len(page1["items"]) == 3
    assert len(page2["items"]) >= 1
    assert {i["id"] for i in page1["items"]}.isdisjoint({i["id"] for i in page2["items"]})


def test_auto_claim_verification(client, monkeypatch):
    client.post("/admin/import-sample", headers=ADMIN)
    h = auth(client, "@selam_ai")
    code = client.post("/claims", headers=h).json()["code"]

    monkeypatch.setattr(main_mod, "_fetch_tme_html", lambda _h: "<html>bio without code</html>")
    assert client.post("/claims/verify", headers=h).status_code == 400

    monkeypatch.setattr(main_mod, "_fetch_tme_html", lambda _h: f"<html><div>{code}</div></html>")
    res = client.post("/claims/verify", headers=h)
    assert res.status_code == 200
    data = res.json()
    assert data["handle_verified"] and data["telegram_listings_linked"] >= 2


def test_rate_limiting(client):
    for _ in range(10):
        r = client.post("/auth/register", json={"handle": "ab", "password": "password123"})
        assert r.status_code == 422
    blocked = client.post("/auth/register", json={"handle": "ab", "password": "password123"})
    assert blocked.status_code == 429
