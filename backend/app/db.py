import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

from . import config

try:
    import psycopg
    from psycopg.rows import dict_row
    IntegrityError = (sqlite3.IntegrityError, psycopg.IntegrityError)
except ImportError:
    psycopg = None
    dict_row = None
    IntegrityError = (sqlite3.IntegrityError,)

SCHEMA = """
CREATE TABLE IF NOT EXISTS sellers(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  handle TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  handle_verified INTEGER NOT NULL DEFAULT 0,
  verified INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS listings(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  dedupe_key TEXT NOT NULL UNIQUE,
  group_key TEXT,
  source TEXT NOT NULL CHECK(source IN ('telegram','seller_upload')),
  channel TEXT,
  message_url TEXT,
  seller_id INTEGER REFERENCES sellers(id),
  seller_handle TEXT NOT NULL,
  contact_handle TEXT,
  title TEXT,
  product TEXT NOT NULL,
  plan TEXT NOT NULL,
  months INTEGER NOT NULL,
  price_etb INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'ETB',
  price_original REAL,
  offer_type TEXT NOT NULL,
  payment_methods TEXT NOT NULL DEFAULT '[]',
  warranty_days INTEGER NOT NULL DEFAULT 0,
  proof_url TEXT,
  status TEXT NOT NULL DEFAULT 'live'
    CHECK(status IN ('pending','live','rejected','expired','removed')),
  confidence REAL,
  raw_text TEXT,
  posted_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status, posted_at);
CREATE INDEX IF NOT EXISTS idx_listings_seller ON listings(seller_handle);
CREATE TABLE IF NOT EXISTS reports(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_id INTEGER NOT NULL REFERENCES listings(id),
  seller_handle TEXT NOT NULL,
  reporter_id TEXT NOT NULL,
  promised_months INTEGER NOT NULL,
  actual_months INTEGER NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(reporter_id, listing_id)
);
CREATE INDEX IF NOT EXISTS idx_reports_seller ON reports(seller_handle);
CREATE TABLE IF NOT EXISTS claims(
  handle TEXT PRIMARY KEY,
  seller_id INTEGER NOT NULL REFERENCES sellers(id),
  code TEXT NOT NULL,
  confirmed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
"""


def _is_pg() -> bool:
    return bool(config.DATABASE_URL)


class _PgConn:
    """Thin wrapper so psycopg connections accept SQLite-style '?' placeholders."""

    def __init__(self, raw):
        self._raw = raw

    def execute(self, sql: str, params=()):
        return self._raw.execute(sql.replace("?", "%s"), params)


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def to_iso(value) -> str:
    """Normalize a datetime or ISO string to UTC ISO format."""
    if value is None:
        return now()
    if isinstance(value, str):
        value = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc).isoformat(timespec="seconds")


def init_db() -> None:
    migrations = [
        ("contact_handle", "TEXT"),
        ("group_key", "TEXT"),
        ("title", "TEXT"),
        ("currency", "TEXT NOT NULL DEFAULT 'ETB'"),
        ("price_original", "DOUBLE PRECISION" if _is_pg() else "REAL"),
    ]
    if _is_pg():
        pg_schema = (
            SCHEMA.replace("INTEGER PRIMARY KEY AUTOINCREMENT", "SERIAL PRIMARY KEY")
            .replace("REAL", "DOUBLE PRECISION")
        )
        with conn() as c:
            for stmt in pg_schema.split(";"):
                stmt = stmt.strip()
                if stmt:
                    c.execute(stmt)
            for col, col_def in migrations:
                c.execute(f"ALTER TABLE listings ADD COLUMN IF NOT EXISTS {col} {col_def}")
            c.execute("CREATE INDEX IF NOT EXISTS idx_listings_group ON listings(group_key)")
        return

    Path(config.DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    with conn() as c:
        c.executescript(SCHEMA)
        existing = {r["name"] for r in c.execute("PRAGMA table_info(listings)").fetchall()}
        for col, col_def in migrations:
            if col not in existing:
                c.execute(f"ALTER TABLE listings ADD COLUMN {col} {col_def}")
        c.execute("CREATE INDEX IF NOT EXISTS idx_listings_group ON listings(group_key)")


@contextmanager
def conn():
    if _is_pg():
        if psycopg is None:
            raise RuntimeError("psycopg is required when DATABASE_URL is set")
        raw = psycopg.connect(config.DATABASE_URL, row_factory=dict_row)
        try:
            yield _PgConn(raw)
            raw.commit()
        except Exception:
            raw.rollback()
            raise
        finally:
            raw.close()
        return

    c = sqlite3.connect(config.DB_PATH)
    c.row_factory = sqlite3.Row
    c.execute("PRAGMA foreign_keys=ON")
    try:
        yield c
        c.commit()
    except Exception:
        c.rollback()
        raise
    finally:
        c.close()
