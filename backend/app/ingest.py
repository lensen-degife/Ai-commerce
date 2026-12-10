import hashlib
import json
import re
from typing import Optional

from . import db, parser


def make_group_key(channel: str, title: str, offer_type: str, months: int) -> str:
    norm_title = re.sub(r"[^a-z0-9]", "", title.lower())
    raw = f"{channel.strip().lstrip('@').lower()}|{norm_title}|{offer_type}|{months}"
    return hashlib.sha1(raw.encode()).hexdigest()


def ingest_post(c, text: str, channel: str, message_url: Optional[str] = None,
                posted_at=None, seller_handle: Optional[str] = None) -> dict:
    """Parse one post and store all offers. Returns {items, new, refreshed}."""
    items = parser.extract_items(text)
    if not items:
        return {"items": 0, "new": 0, "refreshed": 0}

    ch_clean = channel.strip().lstrip("@").lower()
    seller = "@" + ch_clean
    posted_iso = db.to_iso(posted_at)
    new_count = 0
    refreshed_count = 0

    for p in items:
        gkey = make_group_key(ch_clean, p["title"], p["offer_type"], p["months"])
        dkey = f"{gkey}:{p['price_etb']}"
        contact = p["seller_handle"]
        if contact == seller:
            contact = None

        existing = c.execute(
            "SELECT id, posted_at FROM listings WHERE dedupe_key=?", (dkey,)
        ).fetchone()

        if existing:
            if posted_iso > existing["posted_at"]:
                c.execute(
                    "UPDATE listings SET posted_at=?, message_url=? WHERE id=?",
                    (posted_iso, message_url, existing["id"]),
                )
                refreshed_count += 1
        else:
            c.execute(
                "INSERT INTO listings(dedupe_key,group_key,source,channel,message_url,seller_handle,"
                "contact_handle,title,product,plan,months,price_etb,currency,price_original,"
                "offer_type,payment_methods,warranty_days,status,confidence,raw_text,posted_at,created_at) "
                "VALUES(?,?,'telegram',?,?,?,?,?,?,?,?,?,?,?,?,?,?,'live',?,?,?,?)",
                (
                    dkey, gkey, ch_clean, message_url, seller, contact,
                    p["title"], p["product"], p["plan"], p["months"], p["price_etb"],
                    p["currency"], p["price_original"], p["offer_type"],
                    json.dumps(p["payment_methods"]), p["warranty_days"],
                    p["confidence"], text[:1000], posted_iso, db.now(),
                ),
            )
            new_count += 1

        newest = c.execute(
            "SELECT id FROM listings WHERE group_key=? AND status IN ('live','expired') "
            "ORDER BY posted_at DESC, id DESC LIMIT 1",
            (gkey,),
        ).fetchone()
        if newest:
            c.execute("UPDATE listings SET status='live' WHERE id=?", (newest["id"],))
            c.execute(
                "UPDATE listings SET status='expired' WHERE group_key=? AND status='live' AND id!=?",
                (gkey, newest["id"]),
            )

    return {"items": len(items), "new": new_count, "refreshed": refreshed_count}
