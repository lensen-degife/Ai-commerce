"""Turns a messy Telegram post into structured fields. Regex based; tune with real posts."""
import re
from typing import Optional

from . import config

PRODUCTS = {
    "chatgpt": "ChatGPT", "openai": "ChatGPT", "gpt": "ChatGPT",
    "claude": "Claude", "anthropic": "Claude",
    "copilot": "Copilot", "gemini": "Gemini",
}
PLANS = ["plus", "pro", "team", "max", "advanced", "business", "go"]
PLAN_RE = re.compile(r"\b(" + "|".join(PLANS) + r")\b", re.I)
PAYMENTS = {
    "telebirr": "Telebirr", "tele birr": "Telebirr", "cbe birr": "CBE Birr", "cbebirr": "CBE Birr",
    "commercial bank": "Bank transfer", "bank": "Bank transfer", "usdt": "USDT", "cash": "Cash",
}

NUM = r"(?<![\d.,])(\d[\d,]*(?:\.\d+)?)"
ETB_AFTER = re.compile(rf"{NUM}\s*(?:birr|etb|br\b|ብር\b)", re.I)
ETB_BEFORE = re.compile(rf"(?:birr|etb|ብር)\s*[:=]?\s*{NUM}", re.I)
USD_AFTER = re.compile(rf"{NUM}\s*(?:usd(?!t)|dollars?)\b", re.I)
USD_SYMBOL = re.compile(rf"\$\s*{NUM}")
USD_BEFORE = re.compile(rf"\busd(?!t)\s*[:=]?\s*{NUM}", re.I)

WARRANTY_AFTER = re.compile(r"\bwarranty\s*[:=-]?\s*(\d+)\s*[-\s]*days?\b", re.I)
WARRANTY_BEFORE = re.compile(r"\b(\d+)\s*[-\s]*days?\s*[-\s]*warranty\b", re.I)
NO_WARRANTY = re.compile(r"\bno\s+warranty\b", re.I)

MONTHS = re.compile(r"(?<![\d.,])(\d+)\s*[-\s]*(?:months?|mos?|m|ወር)\b", re.I)
YEARS = re.compile(r"(?<![\d.,])(\d+)\s*[-\s]*(?:years?|yrs?|yr)\b", re.I)
DAYS = re.compile(r"(?<![\d.,])(\d+)\s*[-\s]*days?\b", re.I)

SHARED = re.compile(r"\b(shared?|pooled|slot|family plan)\b", re.I)
PROVIDED = re.compile(
    r"\b(?:e?mail\s*[+&/]\s*pass(?:word)?|e?mail\s+and\s+pass(?:word)?|login\s+details|credentials)\b",
    re.I,
)
OWN = re.compile(r"(your (own )?(email|account|gmail)|own account|activate[d]? on your)", re.I)
HANDLE = re.compile(r"@[A-Za-z0-9_]{5,32}")
NOISE_WORDS = re.compile(
    r"\b(?:restocked|restock|flash\s+sale|hot\s+sale|sale|available|in\s+stock|new\s+stock|"
    r"limited|offer|promo|discount|only|dm|contact)\b",
    re.I,
)


def clean_text(text: str) -> str:
    s = re.sub(r"~~.*?~~", " ", text, flags=re.S)
    return s.replace("*", "").replace("`", "")


def find_product_span(t: str) -> tuple[Optional[str], int]:
    best = None
    for key, name in PRODUCTS.items():
        m = re.search(rf"\b{re.escape(key)}", t)
        if m and (best is None or m.start() < best[0]):
            best = (m.start(), m.end(), name)
    return (best[2], best[1]) if best else (None, -1)


def find_product(t: str) -> Optional[str]:
    return find_product_span(t)[0]


def parse_price(s: str) -> tuple[Optional[int], Optional[float], Optional[str]]:
    etb_matches = [m for rx in (ETB_AFTER, ETB_BEFORE) if (m := rx.search(s))]
    if etb_matches:
        m = min(etb_matches, key=lambda x: x.start())
        amt = float(m.group(1).replace(",", ""))
        if amt > 0:
            return round(amt), amt, "ETB"

    usd_matches = [m for rx in (USD_AFTER, USD_SYMBOL, USD_BEFORE) if (m := rx.search(s))]
    if usd_matches:
        m = min(usd_matches, key=lambda x: x.start())
        amt = float(m.group(1).replace(",", ""))
        if amt > 0:
            return round(amt * config.USD_RATE_ETB), amt, "USD"

    return None, None, None


def parse_warranty(s: str) -> int:
    if NO_WARRANTY.search(s):
        return 0
    m = WARRANTY_AFTER.search(s) or WARRANTY_BEFORE.search(s)
    if m:
        return max(0, min(int(m.group(1)), 365))
    return 0


def parse_duration(s: str) -> tuple[int, bool]:
    s_dur = WARRANTY_AFTER.sub(" ", WARRANTY_BEFORE.sub(" ", s))
    t = s_dur.lower()
    mm, ym, dm = MONTHS.search(s_dur), YEARS.search(s_dur), DAYS.search(s_dur)
    if mm:
        months, explicit = int(mm.group(1)), True
    elif ym:
        months, explicit = int(ym.group(1)) * 12, True
    elif dm:
        months, explicit = max(1, round(int(dm.group(1)) / 30)), True
    elif re.search(r"\b(annual|yearly)\b", t):
        months, explicit = 12, True
    elif re.search(r"\bmonthly\b", t):
        months, explicit = 1, True
    elif re.search(r"\b(lifetime|forever)\b", t):
        months, explicit = 60, True
    else:
        months, explicit = 1, False
    return max(1, min(months, 120)), explicit


def parse_offer_type(s: str) -> str:
    if SHARED.search(s):
        return "shared_account"
    if PROVIDED.search(s):
        return "provided_account"
    if OWN.search(s):
        return "own_account"
    return "unknown"


def make_title(line: str, product: Optional[str], plan: str) -> str:
    s = line
    for rx in (ETB_AFTER, ETB_BEFORE, USD_AFTER, USD_SYMBOL, USD_BEFORE):
        s = rx.sub(" ", s)
    s = HANDLE.sub(" ", s)
    s = re.sub(r"https?://\S+", " ", s)
    s = re.sub(r"\(\d+\)", " ", s)
    s = re.sub(r"[\U00010000-\U0010ffff\u2600-\u27bf\ufe0f]+", " ", s)
    s = NOISE_WORDS.sub(" ", s)
    s = re.sub(r"[·•|]+", " ", s)
    s = re.sub(r"\s+", " ", s).strip(" -,:./!")
    if not s and product:
        return f"{product} {plan}"
    return s


def _build_offer(primary: str, fallback: Optional[str], title_src: str, full_text: str) -> dict:
    t = primary.lower()
    product, prod_end = find_product_span(t)
    plan_match = PLAN_RE.search(t[prod_end:]) if prod_end >= 0 else PLAN_RE.search(t)
    plan = plan_match.group(1).capitalize() if plan_match else "Standard"

    price_etb, price_orig, currency = parse_price(primary)
    if price_etb is None and fallback:
        price_etb, price_orig, currency = parse_price(fallback)

    months, explicit = parse_duration(primary)
    if not explicit and fallback:
        months, explicit = parse_duration(fallback)

    offer = parse_offer_type(primary)
    if offer == "unknown" and fallback:
        offer = parse_offer_type(fallback)

    pay = sorted({v for k, v in PAYMENTS.items() if k in t})
    if not pay and fallback:
        pay = sorted({v for k, v in PAYMENTS.items() if k in fallback.lower()})

    warranty = parse_warranty(primary)
    if warranty == 0 and fallback:
        warranty = parse_warranty(fallback)

    handle = HANDLE.search(primary) or HANDLE.search(full_text)
    scope = (primary + " " + (fallback or "")).lower()
    found = [bool(product), price_etb is not None, explicit, offer != "unknown"]

    return {
        "product": product,
        "plan": plan,
        "title": make_title(title_src, product, plan),
        "months": months,
        "months_explicit": explicit,
        "price_etb": price_etb,
        "price_original": price_orig,
        "currency": currency,
        "offer_type": offer,
        "payment_methods": pay,
        "warranty_days": warranty,
        "seller_handle": handle.group(0).lower() if handle else None,
        "confidence": round(sum(found) / 4, 2),
        "unlimited_claim": bool(re.search(r"unlimited|lifetime|forever", scope)),
        "pay_first": bool(re.search(r"pay first|advance payment|payment first|before activation", scope)),
    }


def extract_items(text: str) -> list[dict]:
    cleaned = clean_text(text)
    lines = [ln.strip() for ln in cleaned.splitlines() if ln.strip()]
    both_lines, prod_lines = [], []
    for ln in lines:
        has_prod = find_product(ln.lower()) is not None
        has_price = parse_price(ln)[0] is not None
        if has_prod and has_price:
            both_lines.append(ln)
        elif has_prod:
            prod_lines.append(ln)

    if both_lines:
        fb = cleaned if len(both_lines) == 1 else None
        return [_build_offer(ln, fb, ln, cleaned) for ln in both_lines]

    if prod_lines and parse_price(cleaned)[0] is not None:
        return [_build_offer(prod_lines[0], cleaned, prod_lines[0], cleaned)]

    return []


def extract(text: str) -> dict:
    items = extract_items(text)
    if items:
        return items[0]
    cleaned = clean_text(text)
    return _build_offer(cleaned, None, cleaned, cleaned)
