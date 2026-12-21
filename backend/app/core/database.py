
import os
from pathlib import Path

from dotenv import load_dotenv
from psycopg_pool import ConnectionPool

PROJECT_ROOT = Path(__file__).resolve().parents[3]

load_dotenv(PROJECT_ROOT / ".env")


def create_pool() -> ConnectionPool:
    """Create the application's PostgreSQL connection pool."""

    return ConnectionPool(
        kwargs={
            "host": os.getenv("DB_HOST", "127.0.0.1"),
            "port": int(os.getenv("DB_PORT", "5433")),
            "dbname": os.environ["POSTGRES_DB"],
            "user": os.environ["API_DB_USER"],
            "password": os.environ["API_DB_PASSWORD"],
            "connect_timeout": 5,
            "options": "-c default_transaction_read_only=on",
        },
        min_size=2,
        max_size=5,
        max_waiting=20,
        timeout=5,
        open=False,
        name="agro-metric-api-pool",
    )
