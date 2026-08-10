import time
import logging
from typing import Optional, Dict, Tuple

logger = logging.getLogger("codeatlas.cache")


class MemoryCacheFallback:
    """
    In-memory dictionary cache enforcing TTL durations, serving as local backup
    when connection to Redis is disabled or fails.
    """

    def __init__(self):
        # Store layout: {key: (value, expiry_timestamp)}
        self._store: Dict[str, Tuple[str, float]] = {}

    def get(self, key: str) -> Optional[str]:
        if key not in self._store:
            return None
        val, expiry = self._store[key]
        if time.time() > expiry:
            del self._store[key]
            return None
        return val

    def set(self, key: str, value: str, ttl: int = 3600) -> None:
        self._store[key] = (value, time.time() + ttl)

    def delete(self, key: str) -> None:
        if key in self._store:
            del self._store[key]


class RedisCache:
    """
    Redis connection wrapper attempting to interface with standard Redis database,
    falling back to standard local memory storage on connectivity errors.
    """

    def __init__(self):
        self.fallback = MemoryCacheFallback()
        self.client = None
        self._initialized = False

    def _init_client(self):
        if self._initialized:
            return
        self._initialized = True
        try:
            import redis
            from backend.app.core.config import settings
            # Only connect if REDIS_HOST is set
            redis_host = getattr(settings, "REDIS_HOST", None) or "localhost"
            self.client = redis.Redis(host=redis_host, port=6379, db=0, socket_timeout=2)
            # Test connection
            self.client.ping()
            logger.info("Successfully connected to Redis cache database")
        except Exception as e:
            logger.info("Redis server is not running or redis-py is not installed. Falling back to in-memory caching.")
            self.client = None

    def get(self, key: str) -> Optional[str]:
        self._init_client()
        if self.client:
            try:
                val = self.client.get(key)
                if val:
                    return val.decode("utf-8")
            except Exception as e:
                logger.error(f"Redis get failed: {str(e)}. Using in-memory fallback.")
        return self.fallback.get(key)

    def set(self, key: str, value: str, ttl: int = 3600) -> None:
        self._init_client()
        if self.client:
            try:
                self.client.setex(key, ttl, value)
                return
            except Exception as e:
                logger.error(f"Redis set failed: {str(e)}. Using in-memory fallback.")
        self.fallback.set(key, value, ttl)

    def delete(self, key: str) -> None:
        self._init_client()
        if self.client:
            try:
                self.client.delete(key)
                return
            except Exception as e:
                logger.error(f"Redis delete failed: {str(e)}. Using in-memory fallback.")
        self.fallback.delete(key)


# Singleton RedisCache instance
redis_cache = RedisCache()
