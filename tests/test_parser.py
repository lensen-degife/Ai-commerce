from app import parser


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
