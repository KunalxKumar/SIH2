"""
Database Module — PostgreSQL/PostGIS & Fallback Manager.
Supports async SQLAlchemy sessions when PostgreSQL is connected,
while maintaining seamless in-memory/file-based fallback for local demos.
"""

import os
import sys
from typing import AsyncGenerator, Optional
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy import text
from server.core.config import settings

# Directory for file-based GeoJSON cache
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

# Global state
is_postgres_connected: bool = False
async_engine = None
AsyncSessionLocal = None

# Initialize SQLAlchemy engine if database_url is provided
if settings.database_url:
    try:
        # Convert postgresql:// to postgresql+asyncpg:// if needed
        db_url = settings.database_url
        if db_url.startswith("postgresql://") and not db_url.startswith("postgresql+asyncpg://"):
            db_url = db_url.replace("postgresql://", "postgresql+asyncpg://", 1)

        async_engine = create_async_engine(
            db_url,
            echo=False,
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=10,
        )
        AsyncSessionLocal = async_sessionmaker(
            bind=async_engine,
            class_=AsyncSession,
            expire_on_commit=False,
            autocommit=False,
            autoflush=False,
        )
    except Exception as e:
        print(f"[DB] Engine initialization notice: {e}")


async def init_db():
    """
    Initialize database connection.
    Attempts to connect to PostgreSQL. If unavailable, falls back gracefully.
    """
    global is_postgres_connected

    os.makedirs(DATA_DIR, exist_ok=True)

    if async_engine:
        try:
            async with async_engine.connect() as conn:
                res = await conn.execute(text("SELECT 1;"))
                if res.scalar() == 1:
                    is_postgres_connected = True
                    print("[DB] PostgreSQL connected successfully.")
                    await run_migrations()
        except Exception as e:
            is_postgres_connected = False
            print(f"[DB] PostgreSQL not reachable ({e}). Operating in resilient fallback mode.")
    else:
        print("[DB] No DATABASE_URL configured. Operating in resilient fallback mode.")


async def get_db() -> AsyncGenerator[Optional[AsyncSession], None]:
    """
    FastAPI dependency for async PostgreSQL sessions.
    Yields AsyncSession if PostgreSQL is connected, otherwise yields None.
    """
    if is_postgres_connected and AsyncSessionLocal:
        async with AsyncSessionLocal() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise
    else:
        yield None


async def run_migrations():
    """
    Apply server/db/init.sql to the active PostgreSQL database.
    """
    init_sql_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "db", "init.sql")
    if not os.path.exists(init_sql_path):
        print(f"[DB] Schema file not found: {init_sql_path}")
        return False

    if not async_engine:
        print("[DB] Cannot run migrations: async_engine not initialized.")
        return False

    try:
        with open(init_sql_path, "r", encoding="utf-8") as f:
            sql_content = f.read()

        async with async_engine.begin() as conn:
            # Execute raw SQL script
            await conn.execute(text(sql_content))
        print("[DB] Successfully applied init.sql schema to PostgreSQL!")
        return True
    except Exception as e:
        print(f"[DB] Error executing init.sql: {e}")
        return False


if __name__ == "__main__":
    import asyncio

    async def main():
        print("Testing PostgreSQL connection & migrations...")
        await init_db()
        if is_postgres_connected:
            await run_migrations()
        else:
            print("PostgreSQL is currently offline. Start PostgreSQL and re-run.")

    asyncio.run(main())
