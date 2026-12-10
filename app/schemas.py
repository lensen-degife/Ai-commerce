import re
from typing import List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

Product = Literal["ChatGPT", "Claude", "Copilot", "Gemini"]
OfferType = Literal["own_account", "shared_account", "provided_account", "unknown"]
PAYMENT_METHODS = {"Telebirr", "CBE Birr", "Bank transfer", "Cash", "USDT"}
HANDLE_RE = re.compile(r"^@?[A-Za-z0-9_]{5,32}$")


def norm_handle(value: str) -> str:
    value = value.strip()
    if not HANDLE_RE.match(value):
        raise ValueError("Telegram handle must be 5-32 letters, digits or underscores")
    return "@" + value.lstrip("@").lower()


class Credentials(BaseModel):
    handle: str
    password: str = Field(min_length=8, max_length=100)

    @field_validator("handle")
    @classmethod
    def _handle(cls, v):
        return norm_handle(v)


class ListingIn(BaseModel):
    product: Product
    plan: str = Field(min_length=1, max_length=40)
    months: int = Field(ge=1, le=36)
    price_etb: int = Field(gt=0, le=1_000_000)
    offer_type: OfferType
    payment_methods: List[str] = Field(default_factory=list)
    warranty_days: int = Field(default=0, ge=0, le=365)
    proof_url: Optional[str] = Field(default=None, max_length=500)

    @field_validator("payment_methods")
    @classmethod
    def _pay(cls, v):
        bad = [m for m in v if m not in PAYMENT_METHODS]
        if bad:
            raise ValueError(f"Unknown payment methods: {bad}. Allowed: {sorted(PAYMENT_METHODS)}")
        return sorted(set(v))


class ReportIn(BaseModel):
    listing_id: int
    reporter_id: str = Field(min_length=8, max_length=64)
    promised_months: int = Field(ge=1, le=36)
    actual_months: int = Field(ge=0, le=36)
    note: Optional[str] = Field(default=None, max_length=500)


class ScamCheckIn(BaseModel):
    text: str = Field(min_length=10, max_length=2000)


class RawPost(BaseModel):
    text: str = Field(min_length=5, max_length=4000)
    channel: str = Field(min_length=1, max_length=100)
    message_url: Optional[str] = None
    posted_at: Optional[str] = None
    seller_handle: Optional[str] = None


class ImportIn(BaseModel):
    posts: List[RawPost] = Field(max_length=200)
