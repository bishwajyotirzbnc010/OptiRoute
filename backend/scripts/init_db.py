"""Initialize the PostgreSQL database and enable the PostGIS extension."""

from pathlib import Path
import sys

from dotenv import load_dotenv
import psycopg
from sqlalchemy.engine import make_url

BACKEND_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BACKEND_DIR / ".env")
sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import settings  # noqa: E402


def main() -> None:
    url = make_url(settings.database_url)
    target_db = url.database or "optiroute"
    admin_url = url.set(database="postgres").render_as_string(hide_password=False).replace(
        "postgresql+psycopg://", "postgresql://", 1
    )
    target_url = url.render_as_string(hide_password=False).replace(
        "postgresql+psycopg://", "postgresql://", 1
    )

    with psycopg.connect(admin_url, autocommit=True) as conn:
        exists = conn.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s", (target_db,)
        ).fetchone()
        if not exists:
            conn.execute(f'CREATE DATABASE "{target_db}"')
            print(f"Created database '{target_db}'.")
        else:
            print(f"Database '{target_db}' already exists.")

    with psycopg.connect(target_url, autocommit=True) as conn:
        conn.execute("CREATE EXTENSION IF NOT EXISTS postgis;")
        version = conn.execute("SELECT PostGIS_Version();").fetchone()[0]
        print(f"PostGIS enabled: {version}")


if __name__ == "__main__":
    main()
