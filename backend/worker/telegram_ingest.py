"""Reads public Telegram channels and stores parsed offers.

Run from the project root:  python -m worker.telegram_ingest
First run asks for your phone number and a login code. Use a separate Telegram account.
"""
import asyncio
import os
import sys

from app import config, db, ingest

try:
    from telethon import TelegramClient
except ImportError:
    sys.exit("Install the worker dependencies first: pip install -r requirements-worker.txt")


async def run() -> None:
    api_id = os.getenv("TELEGRAM_API_ID")
    api_hash = os.getenv("TELEGRAM_API_HASH")
    channels = [c.strip() for c in os.getenv("TELEGRAM_CHANNELS", "").split(",") if c.strip()]
    limit = int(os.getenv("TELEGRAM_MESSAGE_LIMIT", "300"))
    if not (api_id and api_hash and channels):
        sys.exit("Set TELEGRAM_API_ID, TELEGRAM_API_HASH and TELEGRAM_CHANNELS in .env")

    db.init_db()
    stored = refreshed = skipped = 0
    async with TelegramClient("worker/telegram", int(api_id), api_hash) as client:
        for ch in channels:
            async for msg in client.iter_messages(ch, limit=limit):
                if not msg.text:
                    continue
                with db.conn() as c:
                    res = ingest.ingest_post(
                        c, msg.text, ch, f"https://t.me/{ch}/{msg.id}", msg.date)
                stored += res["new"]
                refreshed += res["refreshed"]
                skipped += 1 if res["items"] == 0 else 0
            await asyncio.sleep(2)  # be gentle with Telegram
    print(f"Stored {stored} new listings, refreshed {refreshed}, skipped {skipped} posts (no match).")
    with db.conn() as c:
        from datetime import datetime, timedelta, timezone
        cutoff = (datetime.now(timezone.utc) - timedelta(days=config.LISTING_MAX_AGE_DAYS)).isoformat(timespec="seconds")
        n = c.execute("UPDATE listings SET status='expired' WHERE status='live' AND posted_at<?", (cutoff,)).rowcount
    print(f"Expired {n} old listings.")


if __name__ == "__main__":
    asyncio.run(run())
