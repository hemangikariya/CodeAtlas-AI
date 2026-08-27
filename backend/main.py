import os
from fastapi import FastAPI, Depends, status, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
import uvicorn

# Configuration and Logging
from backend.app.core.config import settings
from backend.app.core.logging import setup_logging, logger
from backend.app.adapters.database.base import get_db
from backend.app.api.v1 import api_router
from backend.app.events import register_subscribers

# Telemetry, Middleware, and Exceptions
from backend.app.telemetry.request_logger import RequestLoggingMiddleware
from backend.app.telemetry.error_tracker import CentralExceptionTracker
from backend.app.telemetry.metrics import REGISTRY
from prometheus_client import generate_latest, CONTENT_TYPE_LATEST
from backend.app.cache.redis_cache import redis_cache

# Setup system logs
setup_logging()

# Register event subscribers
register_subscribers()

from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up CodeAtlas AI application...")
    try:
        from backend.app.knowledge.embeddings.embedding_factory import EmbeddingFactory
        logger.info("Pre-loading sentence-transformers embedding model...")
        # Pre-initialize embedding provider to avoid on-request weight resolution
        EmbeddingFactory.get_provider()
        logger.info("Embedding model pre-loaded successfully during startup.")
    except Exception as e:
        logger.error(f"Failed to pre-load embedding model during startup: {e}")
    yield
    logger.info("Shutting down CodeAtlas AI application...")

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="CodeAtlas AI Enterprise API Platform",
    version="1.0.0",
    debug=settings.DEBUG,
    lifespan=lifespan
)

# Global Observability Middleware
app.add_middleware(RequestLoggingMiddleware)

# Centralized Uncaught Exceptions Handler
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return await CentralExceptionTracker.handle_exception(request, exc)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[str(origin).strip("/") for origin in settings.BACKEND_CORS_ORIGINS],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include main router
app.include_router(api_router, prefix=settings.API_V1_STR)


@app.get("/live", status_code=status.HTTP_200_OK, tags=["system"])
async def live_check():
    """
    Liveness probe verifying that the API server process is responding.
    """
    return {"status": "alive"}


@app.get("/ready", status_code=status.HTTP_200_OK, tags=["system"])
async def ready_check(db: AsyncSession = Depends(get_db)):
    """
    Readiness probe asserting database connectivity, Redis connection, and ML registry availability.
    """
    db_ok = False
    try:
        await db.execute(select(1))
        db_ok = True
    except Exception as e:
        logger.error(f"Readiness check failed database connection: {str(e)}")

    redis_ok = False
    try:
        redis_cache.set("readiness_ping", "ok", ttl=5)
        if redis_cache.get("readiness_ping") == "ok":
            redis_ok = True
    except Exception as e:
        logger.error(f"Readiness check failed Redis connectivity: {str(e)}")

    # Model registry directory presence check
    registry_ok = os.path.exists("backend/data/models")

    if db_ok and redis_ok and registry_ok:
        return {
            "status": "ready",
            "dependencies": {
                "database": "connected",
                "redis": "connected",
                "ml_registry": "available"
            }
        }
    else:
        return Response(
            content=b"Service Not Ready",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE
        )


@app.get("/health", status_code=status.HTTP_200_OK, tags=["system"])
async def health_check(db: AsyncSession = Depends(get_db)):
    """
    Detailed health check of the platform.
    """
    try:
        await db.execute(select(1))
        db_status = "healthy"
    except Exception:
        db_status = "unhealthy"

    return {
        "status": "healthy" if db_status == "healthy" else "unhealthy",
        "components": {
            "database": db_status
        }
    }


@app.get("/metrics", tags=["system"])
async def get_metrics():
    """
    Serves Prometheus-formatted metrics to monitoring scrapers.
    """
    return Response(
        content=generate_latest(REGISTRY),
        media_type=CONTENT_TYPE_LATEST
    )


@app.get("/version", status_code=status.HTTP_200_OK, tags=["system"])
async def version_info():
    """
    Return active release details.
    """
    return {
        "version": "1.0.0",
        "phase": "Phase 7 - Platform Completion"
    }


if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
