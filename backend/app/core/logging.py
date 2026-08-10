import os
import sys
import json
import logging
from logging.handlers import RotatingFileHandler
from datetime import datetime
from backend.app.core.config import settings
from backend.app.telemetry.tracing import TelemetryTracer


class JSONFormatter(logging.Formatter):
    """
    Structured JSON formatter appending trace parameters (correlation_id, request_id)
    to logs for backend observability.
    """

    def format(self, record):
        ctx = TelemetryTracer.get_context()
        log_data = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "level": record.levelname,
            "service": "codeatlas-backend",
            "logger": record.name,
            "message": record.getMessage(),
            "request_id": ctx.get("request_id", ""),
            "correlation_id": ctx.get("correlation_id", ""),
            "trace_id": ctx.get("trace_id", ""),
            "span_id": ctx.get("span_id", "")
        }
        if record.exc_info:
            log_data["exception"] = self.formatException(record.exc_info)
        return json.dumps(log_data)


def setup_logging():
    log_level = logging.DEBUG if settings.DEBUG else logging.INFO
    root_logger = logging.getLogger()
    root_logger.setLevel(log_level)

    # Clear existing handlers
    root_logger.handlers.clear()

    # 1. Console Stream Handler
    console_handler = logging.StreamHandler(sys.stdout)
    if os.environ.get("ENVIRONMENT") == "production":
        console_handler.setFormatter(JSONFormatter())
    else:
        # Easy-to-read local console layout
        console_handler.setFormatter(
            logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s")
        )
    root_logger.addHandler(console_handler)

    # 2. Local Rotating File Handler (skip in tests to avoid Windows file lock contentions)
    if os.environ.get("ENVIRONMENT") != "testing":
        log_dir = "backend/data/logs"
        os.makedirs(log_dir, exist_ok=True)
        log_file_path = os.path.join(log_dir, "codeatlas.log")
        
        file_handler = RotatingFileHandler(
            log_file_path,
            maxBytes=10 * 1024 * 1024,  # 10 MB limit
            backupCount=5,
            encoding="utf-8"
        )
        # File handler always writes structured JSON logs for audit trail
        file_handler.setFormatter(JSONFormatter())
        root_logger.addHandler(file_handler)

    # Silence verbose dependencies logs
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)
    logging.getLogger("aiosqlite").setLevel(logging.WARNING)


# Expose shared logger instance
logger = logging.getLogger("codeatlas")
