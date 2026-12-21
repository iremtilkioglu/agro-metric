"""Configure the restricted reader role in the production database."""

import subprocess
from pathlib import Path

from dotenv import dotenv_values
from psycopg import sql

ROOT = Path(__file__).resolve().parents[2]
ENV_FILE = ROOT / ".env.production"


def main() -> None:
    config = dotenv_values(ENV_FILE)

    expected = {
        "POSTGRES_DB": "agro_metric",
        "POSTGRES_USER": "agro_metric_admin",
        "API_DB_USER": "agro_metric_reader",
    }

    for key, value in expected.items():
        if config.get(key) != value:
            raise SystemExit(f"[ABORTED] Unexpected {key}")

    password = config.get("API_DB_PASSWORD")
    admin_password = config.get("POSTGRES_PASSWORD")

    if not password or len(password) < 32:
        raise SystemExit("[ABORTED] Invalid reader password")

    if not admin_password or password == admin_password:
        raise SystemExit("[ABORTED] Credentials must be independent")

    command = [
        "docker",
        "compose",
        "--env-file",
        ".env.production",
        "-f",
        "compose.production.yaml",
        "exec",
        "-T",
        "database",
        "psql",
        "-X",
        "-v",
        "ON_ERROR_STOP=1",
        "-U",
        "agro_metric_admin",
        "-d",
        "agro_metric",
    ]

    statement = sql.SQL("ALTER ROLE {} LOGIN PASSWORD {};").format(
        sql.Identifier("agro_metric_reader"),
        sql.Literal(password),
    )

    result = subprocess.run(
        command,
        input=statement.as_string() + chr(10),
        text=True,
        capture_output=True,
        cwd=ROOT,
        check=False,
    )

    if result.returncode != 0:
        raise SystemExit("[ERROR] Production reader configuration failed")

    print("[OK] Production reader configured")


if __name__ == "__main__":
    main()
