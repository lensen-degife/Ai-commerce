import json
from pathlib import Path

from app import config, parser

FIXTURES = Path(__file__).resolve().parent / "fixtures" / "real_posts.json"


def _fixture(name: str) -> str:
    data = json.loads(FIXTURES.read_text(encoding="utf-8"))
    return next(item["text"] for item in data if item["name"] == name)


def test_parses_typical_post():
    p = parser.extract("🔥 CLAUDE PRO 18 MONTHS only 6,000 birr!! unlimited, shared account, pay first via telebirr. DM @abel_subs")
    assert p["product"] == "Claude" and p["plan"] == "Pro"
    assert p["months"] == 18 and p["price_etb"] == 6000
    assert p["offer_type"] == "shared_account"
    assert p["payment_methods"] == ["Telebirr"]
    assert p["seller_handle"] == "@abel_subs"
    assert p["unlimited_claim"] and p["pay_first"]


def test_year_and_amharic_price():
    p = parser.extract("Claude Pro 1 year 9000 birr bank transfer @tech_deals_et")
    assert p["months"] == 12
    q = parser.extract("Claude Pro 3 months ብር 7800 your own account @kal_prem")
    assert q["price_etb"] == 7800 and q["offer_type"] == "own_account"


def test_non_offer_has_no_product_or_price():
    p = parser.extract("Good morning everyone! Meeting at 5pm")
    assert p["product"] is None and p["price_etb"] is None


def test_usd_struckout_provided_and_warranty(monkeypatch):
    monkeypatch.setattr(config, "USD_RATE_ETB", 150.0)
    items = parser.extract_items(_fixture("usd_struckout_provided_warranty"))
    assert len(items) == 1
    p = items[0]
    assert p["product"] == "ChatGPT" and p["plan"] == "Plus"
    assert p["months"] == 1 and p["months_explicit"]
    assert p["currency"] == "USD"
    assert p["price_original"] == 4.99
    assert p["price_etb"] == round(4.99 * 150.0)
    assert p["offer_type"] == "provided_account"
    assert p["warranty_days"] == 25
    assert p["payment_methods"] == ["Telebirr"]
    assert p["seller_handle"] == "@seller_helper"
    assert p["title"] == "ChatGPT Plus 1M"


def test_decimal_etb_and_catalog_multi():
    items = parser.extract_items(_fixture("catalog_multi_gemini"))
    assert len(items) == 2
    assert [i["product"] for i in items] == ["Gemini", "Gemini"]
    assert [i["months"] for i in items] == [6, 12]
    assert [i["price_etb"] for i in items] == [500, 400]
    assert [i["price_original"] for i in items] == [500.0, 400.0]
    assert all(i["currency"] == "ETB" and i["plan"] == "Plus" for i in items)


def test_one_tracked_line_catalog_uses_own_price_and_post_fallback():
    items = parser.extract_items(_fixture("catalog_one_tracked_line"))
    assert len(items) == 1
    p = items[0]
    assert p["product"] == "Claude" and p["plan"] == "Pro"
    assert p["months"] == 18
    assert p["price_etb"] == 1900
    assert p["warranty_days"] == 25
    assert p["payment_methods"] == ["Telebirr"]


def test_etb_wins_over_usd_and_usdt_not_usd():
    items = parser.extract_items(_fixture("both_currencies_etb_wins"))
    assert len(items) == 1
    p = items[0]
    assert p["product"] == "Copilot" and p["plan"] == "Pro"
    assert p["currency"] == "ETB" and p["price_etb"] == 1450
    assert p["offer_type"] == "own_account"

    usdt_only = parser.extract_items("Claude Pro 1M 15 USDT")
    assert usdt_only == []


def test_untracked_no_price_and_chatter_return_empty():
    assert parser.extract_items(_fixture("untracked_grok_cursor")) == []
    assert parser.extract_items(_fixture("no_price_post")) == []
    assert parser.extract_items(_fixture("plain_chatter")) == []
