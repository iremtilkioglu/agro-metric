"""Configure credentials for the restricted API database role."""

import os
import secrets
from pathlib import Path

from dotenv import dotenv_values, set_key
from psycopg import sql

from scripts.db.connection import get_connection

PROJECT_ROOT = Path(__file__).resolve().parents[2]
ENV_PATH = PROJECT_ROOT / ".env"
API_ROLE = "agro_metric_reader"


def main() -> None:
    """Configure local API credentials without exposing secrets."""

    if not ENV_PATH.is_file():
        raise SystemExit("[ABORTED] Local .env file is missing")

    values = dotenv_values(ENV_PATH)

    if (
        values.get("POSTGRES_DB") != "agro_metric"
        or values.get("DB_HOST") != "127.0.0.1"
        or values.get("DB_PORT") != "5433"
    ):
        raise SystemExit("[ABORTED] Expected local development database")

    password = (
        values.get("API_DB_PASSWORD")
        or secrets.token_urlsafe(48)
    )

    with get_connection() as conn:
        database, port = conn.execute(
            "SELECT current_database(), inet_server_port()"
        ).fetchone()

        if database != "agro_metric" or port != 5432:
            raise SystemExit("[ABORTED] Unexpected database target")

        conn.execute(
            sql.SQL("ALTER ROLE {} LOGIN PASSWORD {}").format(
                sql.Identifier(API_ROLE),
                sql.Literal(password),
            )
        )

    set_key(str(ENV_PATH), "API_DB_USER", API_ROLE)
    set_key(str(ENV_PATH), "API_DB_PASSWORD", password)

    os.chmod(ENV_PATH, 0o600)

    print("[OK] API reader credentials configured")
    print("[OK] Local environment permissions secured")


if __name__ == "__main__":
    main()
