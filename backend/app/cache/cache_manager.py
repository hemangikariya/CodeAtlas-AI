import json
import logging
from typing import Optional, Any
from backend.app.cache.redis_cache import redis_cache
from backend.app.telemetry.metrics import CACHE_OPERATIONS

logger = logging.getLogger("codeatlas.cache")


class CacheManager:
    """
    Orchestrates application-level cache lookups (embeddings, retrieval lists, ML runs)
    with strict snapshot context isolation and token tracking metrics.
    """

    @staticmethod
    def _track(cache_type: str, is_hit: bool) -> None:
        result = "hit" if is_hit else "miss"
        CACHE_OPERATIONS.labels(cache_type=cache_type, result=result).inc()

    @classmethod
    def get_embedding(cls, snapshot_id: str, chunk_id: str) -> Optional[Any]:
        key = f"embed:{snapshot_id}:{chunk_id}"
        val = redis_cache.get(key)
        hit = val is not None
        cls._track("embedding", hit)
        if hit:
            return json.loads(val)
        return None

    @classmethod
    def set_embedding(cls, snapshot_id: str, chunk_id: str, vector: Any) -> None:
        key = f"embed:{snapshot_id}:{chunk_id}"
        # Embeddings are static across snapshots, cache with long TTL (1 day)
        redis_cache.set(key, json.dumps(vector), ttl=86400)

    @classmethod
    def get_hybrid_retrieval(cls, snapshot_id: str, query: str) -> Optional[Any]:
        key = f"hybrid:{snapshot_id}:{hash(query)}"
        val = redis_cache.get(key)
        hit = val is not None
        cls._track("hybrid_retrieval", hit)
        if hit:
            return json.loads(val)
        return None

    @classmethod
    def set_hybrid_retrieval(cls, snapshot_id: str, query: str, data: Any, ttl: int = 600) -> None:
        key = f"hybrid:{snapshot_id}:{hash(query)}"
        redis_cache.set(key, json.dumps(data), ttl=ttl)

    @classmethod
    def get_ml_prediction(cls, snapshot_id: str, prediction_type: str) -> Optional[Any]:
        key = f"ml:{snapshot_id}:{prediction_type}"
        val = redis_cache.get(key)
        hit = val is not None
        cls._track("ml_prediction", hit)
        if hit:
            return json.loads(val)
        return None

    @classmethod
    def set_ml_prediction(cls, snapshot_id: str, prediction_type: str, result: Any, ttl: int = 1200) -> None:
        key = f"ml:{snapshot_id}:{prediction_type}"
        redis_cache.set(key, json.dumps(result), ttl=ttl)

    @classmethod
    def get_ai_result(cls, snapshot_id: str, key_suffix: str) -> Optional[str]:
        key = f"ai:{snapshot_id}:{key_suffix}"
        val = redis_cache.get(key)
        hit = val is not None
        cls._track("ai_result", hit)
        return val

    @classmethod
    def set_ai_result(cls, snapshot_id: str, key_suffix: str, value: str, ttl: int = 1800) -> None:
        key = f"ai:{snapshot_id}:{key_suffix}"
        redis_cache.set(key, value, ttl=ttl)
