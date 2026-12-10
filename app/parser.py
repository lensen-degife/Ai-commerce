"""Turns a messy Telegram post into structured fields. Regex based; tune with real posts."""
import re

PRODUCTS = {
    "chatgpt": "ChatGPT", "openai": "ChatGPT", "gpt": "ChatGPT",
    "claude": "Claude", "anthropic": "Claude",
    "copilot": "Copilot", "gemini": "Gemini",
}
PLANS = ["plus", "pro", "team", "max", "advanced", "business", "go"]
PAYMENTS = {
    "telebirr": "Telebirr", "tele birr": "Telebirr", "cbe birr": "CBE Birr", "cbebirr": "CBE Birr",
    "commercial bank": "Bank transfer", "bank": "Bank transfer", "usdt": "USDT", "cash": "Cash",
}
PRICE_AFTER = re.compile(r"(\d[\d,]*)\s*(?:birr|etb|br|ብር)\b", re.I)
PRICE_BEFORE = re.compile(r"(?:birr|etb|ብር)\s*[:=]?\s*(\d[\d,]*)", re.I)
MONTHS = re.compile(r"(\d+)\s*(?:months?|mos?|ወር)\b", re.I)
YEARS = re.compile(r"(\d+)\s*(?:years?|yrs?|yr)\b", re.I)
SHARED = re.compile(r"\b(shared?|pooled|slot|family plan)\b", re.I)
OWN = re.compile(r"(your (own )?(email|account|gmail)|own account|activate[d]? on your)", re.I)
HANDLE = re.compile(r"@[A-Za-z0-9_]{5,32}")


def find_product(t: str):
    best = None
    for key, name in PRODUCTS.items():
        i = t.find(key)
        if i != -1 and (best is None or i < best[0]):
            best = (i, name)
    return best[1] if best else None


def extract(text: str) -> dict:
    t = text.lower()
    product = find_product(t)
    plan = next((p.capitalize() for p in PLANS if re.search(rf"\b{p}\b", t)), "Standard")

    price = None
    m = PRICE_AFTER.search(text) or PRICE_BEFORE.search(text)
    if m:
        price = int(m.group(1).replace(",", ""))

    months, explicit = 1, False
    mm, ym = MONTHS.search(text), YEARS.search(text)
    if mm:
        months, explicit = int(mm.group(1)), True
    elif ym:
        months, explicit = int(ym.group(1)) * 12, True
    elif re.search(r"\b(annual|yearly)\b", t):
        months, explicit = 12, True
    elif re.search(r"\bmonthly\b", t):
        months, explicit = 1, True
    months = max(1, min(months, 120))

    if SHARED.search(text):
        offer = "shared_account"
    elif OWN.search(text):
        offer = "own_account"
    else:
        offer = "unknown"

    pay = sorted({v for k, v in PAYMENTS.items() if k in t})
    handle = HANDLE.search(text)
    found = [bool(product), price is not None, explicit, offer != "unknown"]
    return {
        "product": product, "plan": plan, "months": months, "months_explicit": explicit,
        "price_etb": price, "offer_type": offer, "payment_methods": pay,
        "seller_handle": handle.group(0).lower() if handle else None,
        "confidence": round(sum(found) / 4, 2),
        "unlimited_claim": bool(re.search(r"unlimited|lifetime|forever", t)),
        "pay_first": bool(re.search(r"pay first|advance payment|payment first|before activation", t)),
    }
