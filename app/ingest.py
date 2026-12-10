import hashlib
import json
import re
from typing import Optional

from . import db, parser


def dedupe_key(channel: str, message_url: Optional[str], text: str) -> str:
    return message_url or hashlib.sha1(f"{channel}|{text}".encode()).hexdigest()


def ingest_post(c, text: str, channel: str, message_url: Optional[str] = None,
                posted_at=None, seller_handle: Optional[str] = None) -> Optional[int]:
    """Parse one post and store it. Returns the new listing id, or None if skipped."""
    p = parser.extract(text)
    if not p["product"] or not p["price_etb"]:
        return None
    handle = p["seller_handle"] or (seller_handle.lower() if seller_handle else None)
    if not handle:
        handle = "@" + re.sub(r"\W+", "_", channel).strip("_").lower()
    cur = c.execute(
        "INSERT OR IGNORE INTO listings(dedupe_key,source,channel,message_url,seller_handle,product,plan,"
        "months,price_etb,offer_type,payment_methods,status,confidence,raw_text,posted_at,created_at) "
        "VALUES(?,?,?,?,?,?,?,?,?,?,?,'live',?,?,?,?)",
        (dedupe_key(channel, message_url, text), "telegram", channel, message_url, handle,
         p["product"], p["plan"], p["months"], p["price_etb"], p["offer_type"],
         json.dumps(p["payment_methods"]), p["confidence"], text[:1000], db.to_iso(posted_at), db.now()))
    return cur.lastrowid if cur.rowcount else None
