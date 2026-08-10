import logging
import traceback
from datetime import datetime
from fastapi import Request, Response
from fastapi.responses import JSONResponse
from backend.app.telemetry.tracing import TelemetryTracer

logger = logging.getLogger("codeatlas.error")


class CentralExceptionTracker:
    """
    Centralized handler capturing backend trace exceptions, logging parameters, 
    and returning secure HTTP responses to callers.
    """

    @staticmethod
    async def handle_exception(request: Request, exc: Exception) -> Response:
        ctx = TelemetryTracer.get_context()
        err_type = type(exc).__name__
        tb_str = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))

        log_payload = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "exception_type": err_type,
            "correlation_id": ctx["correlation_id"],
            "request_id": ctx["request_id"],
            "endpoint": request.url.path,
            "traceback": tb_str
        }

        # Structured log containing complete stack trace safely captured on backend
        logger.error(
            f"[UNHANDLED EXCEPTION] {err_type} on {request.url.path} | "
            f"request_id={ctx['request_id']} | Details: {log_payload}"
        )

        # Return safe API response excluding stack trace details
        return JSONResponse(
            status_code=500,
            content={
                "detail": "An internal server error occurred. Please contact support.",
                "request_id": ctx["request_id"]
            }
        )
