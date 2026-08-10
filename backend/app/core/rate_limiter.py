import time
import logging
from typing import Dict, List, Optional
from fastapi import Request, HTTPException, status

logger = logging.getLogger("codeatlas.security")


class SlidingWindowRateLimiter:
    """
    Sliding window rate limiter with Redis-like fallback to memory for local setups.
    Enforces request limits based on request client IP or user credentials.
    """

    def __init__(self):
        # In-memory store for client IP requests history: {ip: [timestamps]}
        self.history: Dict[str, List[float]] = {}
        # Keep Redis client placeholder or fallback logic
        self.redis_client = None

    def check_rate_limit(self, client_key: str, limit_count: int, window_seconds: int) -> None:
        now = time.time()
        cutoff = now - window_seconds

        # Retrieve request timestamps for this key
        timestamps = self.history.get(client_key, [])
        # Filter out stale timestamps
        timestamps = [t for t in timestamps if t > cutoff]

        if len(timestamps) >= limit_count:
            logger.warning(f"Rate limit exceeded for client {client_key}: {len(timestamps)} requests in {window_seconds}s")
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Please try again later."
            )

        # Record this request
        timestamps.append(now)
        self.history[client_key] = timestamps


# Singleton rate limiter instance
limiter = SlidingWindowRateLimiter()


class RateLimit:
    """
    FastAPI dependency applying target rate limits to endpoints.
    """

    def __init__(self, requests: int, window_seconds: int):
        self.requests = requests
        self.window_seconds = window_seconds

    def __call__(self, request: Request):
        # Identify caller by IP address or auth header
        client_key = request.client.host if request.client else "unknown_ip"
        auth_header = request.headers.get("Authorization")
        if auth_header:
            client_key = auth_header  # Unique per user session
            
        limiter.check_rate_limit(client_key, self.requests, self.window_seconds)
