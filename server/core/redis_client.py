"""
Redis client for caching weather data.
Falls back to in-memory dict cache if Redis is unavailable.
"""

import json
from typing import Optional

try:
    import redis.asyncio as aioredis
    HAS_REDIS_LIB = True
except ImportError:
    HAS_REDIS_LIB = False

from server.core.config import settings


class InMemoryCache:
    """Simple in-memory cache fallback when Redis is unavailable."""

    def __init__(self):
        self._store: dict[str, str] = {}
        print("[Cache] Using in-memory cache (Redis unavailable)")

    async def get(self, key: str) -> Optional[str]:
        return self._store.get(key)

    async def set(self, key: str, value: str, ex: int = 0):
        self._store[key] = value

    async def ping(self):
        return True

    async def close(self):
        self._store.clear()


_redis_client = None


async def init_redis():
    """Initialize Redis connection, fall back to in-memory cache."""
    global _redis_client

    if HAS_REDIS_LIB:
        try:
            client = aioredis.from_url(
                settings.redis_url,
                encoding="utf-8",
                decode_responses=True,
            )
            await client.ping()
            _redis_client = client
            print("[Redis] Connected to Redis")
            return
        except Exception as e:
            print(f"[Redis] Connection failed ({e}), using in-memory cache")

    _redis_client = InMemoryCache()


async def get_redis():
    """Get the cache client (Redis or in-memory fallback)."""
    if _redis_client is None:
        await init_redis()
    return _redis_client


async def close_redis():
    """Close cache connection."""
    global _redis_client
    if _redis_client:
        await _redis_client.close()
        _redis_client = None
