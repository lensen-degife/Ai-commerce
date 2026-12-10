import os

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:  # python-dotenv is optional
    pass

DATABASE_URL = os.getenv("DATABASE_URL", "").strip()
DB_PATH = os.getenv("DB_PATH", "data/market.db")
JWT_SECRET = os.getenv("JWT_SECRET", "dev-only-secret-change-me-please-use-a-long-random-value")
ADMIN_TOKEN = os.getenv("ADMIN_TOKEN", "admin-dev-token")
USD_RATE_ETB = float(os.getenv("USD_RATE_ETB", "150"))
LISTING_MAX_AGE_DAYS = int(os.getenv("LISTING_MAX_AGE_DAYS", "30"))
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]

# Approximate official monthly prices in USD. Verify and update before real use.
OFFICIAL_USD = {"ChatGPT": 20.0, "Claude": 20.0, "Copilot": 10.0, "Gemini": 20.0}
