import asyncio, os
from app import config, parser          # importing config loads your .env
from telethon import TelegramClient


async def main():
    api_id = int(os.environ["TELEGRAM_API_ID"])
    api_hash = os.environ["TELEGRAM_API_HASH"]
    channels = [c.strip() for c in os.getenv("TELEGRAM_CHANNELS", "").split(",") if c.strip()]
    async with TelegramClient("worker/telegram", api_id, api_hash) as client:
        for ch in channels:
            print("=" * 60, ch)
            no_product = no_price = ok = 0
            async for m in client.iter_messages(ch, limit=40):
                if not m.text:
                    continue
                p = parser.extract(m.text)
                why = []
                if not p["product"]:
                    why.append("no product"); no_product += 1
                if not p["price_etb"]:
                    why.append("no price"); no_price += 1
                if not why:
                    ok += 1
                print(f"[{m.id}] product={p['product']} price={p['price_etb']} months={p['months']}"
                      f" -> {'OK' if not why else ', '.join(why)}")
                print("    ", m.text[:200].replace("\n", " | "))
            print(f"SUMMARY {ch}: ok={ok}, no_product={no_product}, no_price={no_price}")

asyncio.run(main())