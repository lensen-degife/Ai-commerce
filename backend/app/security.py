import hashlib
import hmac
import os
import time
from collections import defaultdict

import jwt
from fastapi import HTTPException, Request

from . import config

TOKEN_TTL_SECONDS = 12 * 3600
_RATE_BUCKETS: dict[tuple[str, str], list[float]] = defaultdict(list)


def rate_limit(bucket: str, max_calls: int, window_seconds: int = 60):
    def _dep(request: Request) -> None:
        ip = request.client.host if request.client else "unknown"
        key = (bucket, ip)
        now = time.monotonic()
        calls = [t for t in _RATE_BUCKETS[key] if now - t < window_seconds]
        if len(calls) >= max_calls:
            raise HTTPException(429, "Too many requests. Please slow down and try again shortly.")
        calls.append(now)
        _RATE_BUCKETS[key] = calls

    return _dep


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 200_000)
    return f"{salt.hex()}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, dk_hex = stored.split("$")
    except ValueError:
        return False
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), 200_000)
    return hmac.compare_digest(dk.hex(), dk_hex)


def make_token(seller_id: int, handle: str) -> str:
    payload = {"sub": str(seller_id), "handle": handle, "exp": int(time.time()) + TOKEN_TTL_SECONDS}
    return jwt.encode(payload, config.JWT_SECRET, algorithm="HS256")


def decode_token(token: str) -> dict:
    return jwt.decode(token, config.JWT_SECRET, algorithms=["HS256"])
