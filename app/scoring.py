import json

from . import config, parser


def official_monthly_etb(product: str) -> float:
    return config.OFFICIAL_USD.get(product, 0) * config.USD_RATE_ETB


def seller_stats(c, handle: str):
    r = c.execute(
        "SELECT COUNT(*) n, AVG(promised_months) p, AVG(actual_months) a, "
        "SUM(actual_months)*1.0/NULLIF(SUM(promised_months),0) ratio "
        "FROM reports WHERE seller_handle=?", (handle,)).fetchone()
    if not r or r["n"] == 0:
        return None
    return {
        "reports": r["n"],
        "avg_promised_months": round(r["p"], 1),
        "avg_actual_months": round(r["a"], 1),
        "delivery_ratio": round(r["ratio"] or 0, 2),
    }


def compute_flags(product, months, price, offer_type, stats, verified=False):
    flags = []
    off, per = official_monthly_etb(product), price / max(months, 1)
    if off and per < off * 0.4:
        flags.append({"code": "PRICE_FAR_BELOW_MARKET", "level": "high", "label": "Price far below market"})
    if months >= 12:
        flags.append({"code": "LONG_DURATION", "level": "medium", "label": f"{months}-month claim"})
    if offer_type == "shared_account":
        flags.append({"code": "SHARED_ACCOUNT", "level": "medium", "label": "Shared account"})
    if offer_type == "provided_account":
        flags.append({"code": "PROVIDED_ACCOUNT", "level": "medium", "label": "Seller provides the login"})
    if offer_type == "unknown":
        flags.append({"code": "ACCOUNT_TYPE_UNCLEAR", "level": "low", "label": "Account type unclear"})
    if stats and stats["reports"] >= 2 and stats["delivery_ratio"] < 0.5:
        flags.append({"code": "OFTEN_FAILS_EARLY", "level": "high", "label": "Often fails early"})
    if stats and stats["reports"] >= 3 and stats["delivery_ratio"] >= 0.9 and offer_type == "own_account":
        flags.append({"code": "DELIVERS_AS_PROMISED", "level": "good", "label": "Delivers as promised"})
    if verified:
        flags.append({"code": "VERIFIED_SELLER", "level": "good", "label": "Verified seller"})
    return flags


def trust_score(offer_type, stats, flags, verified) -> int:
    score = min(50, stats["delivery_ratio"] * 50) if stats else 20
    if offer_type == "own_account":
        score += 30
    if verified:
        score += 20
    score -= 25 * sum(1 for f in flags if f["level"] == "high")
    return max(0, min(100, round(score)))


def format_listing(c, row) -> dict:
    d = dict(row)
    d["payment_methods"] = json.loads(d["payment_methods"])
    d.pop("raw_text", None)
    d.pop("dedupe_key", None)
    seller = c.execute("SELECT verified, handle_verified FROM sellers WHERE handle=?", (d["seller_handle"],)).fetchone()
    verified = bool(seller and seller["verified"])
    stats = seller_stats(c, d["seller_handle"])
    flags = compute_flags(d["product"], d["months"], d["price_etb"], d["offer_type"], stats, verified)
    off = official_monthly_etb(d["product"])
    per = d["price_etb"] / max(d["months"], 1)
    d.update({
        "seller_verified": verified,
        "seller_handle_verified": bool(seller and seller["handle_verified"]),
        "price_per_month_etb": round(per),
        "official_monthly_etb": round(off),
        "percent_of_official": round(per / off * 100) if off else None,
        "flags": flags,
        "seller_stats": stats,
        "trust_score": trust_score(d["offer_type"], stats, flags, verified),
    })
    return d


def scam_check(c, text: str) -> dict:
    p = parser.extract(text)
    reasons, score = [], 0

    def add(level, msg, pts=0):
        nonlocal score
        reasons.append({"level": level, "message": msg})
        score += pts

    if p["product"] and p["price_etb"] and p["months_explicit"]:
        per = p["price_etb"] / p["months"]
        off = official_monthly_etb(p["product"])
        pct = round(per / off * 100) if off else None
        if off and per < off * 0.4:
            add("high", f"{p['product']} at {round(per)} birr per month is {pct}% of the official price.", 40)
        else:
            add("good", f"{p['product']} at {round(per)} birr per month is {pct}% of the official price.")
    else:
        add("medium", "Could not read the product, price and duration. Check them by hand.", 10)
    if p["months"] >= 12:
        add("medium", f"{p['months']} months is a long claim. Most vendors bill monthly or yearly.", 20)
    if p["offer_type"] == "shared_account":
        add("medium", "Shared account language. Access can be removed at any time.", 20)
    if p["unlimited_claim"]:
        add("high", "Words like unlimited or lifetime are common in scam offers.", 25)
    if p["pay_first"]:
        add("medium", "Asks for payment first. Prefer sellers with a warranty or pay-after-activation.", 10)
    stats = seller_stats(c, p["seller_handle"]) if p["seller_handle"] else None
    if stats:
        bad = stats["delivery_ratio"] < 0.5
        add("high" if bad else "good",
            f"{p['seller_handle']}: promised {stats['avg_promised_months']} months on average, "
            f"buyers got {stats['avg_actual_months']} ({stats['reports']} reports).", 30 if bad else 0)
    risk = "high" if score >= 50 else "medium" if score >= 20 else "low"
    return {"risk": risk, "score": min(score, 100), "reasons": reasons, "parsed": p}
