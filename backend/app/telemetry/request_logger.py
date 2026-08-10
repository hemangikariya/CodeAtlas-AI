import time
import uuid
import logging
from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware
from backend.app.telemetry.tracing import TelemetryTracer
from backend.app.telemetry.metrics import (
    API_REQUEST_COUNT,
    API_LATENCY,
    API_ERROR_RATE
)

logger = logging.getLogger("codeatlas.request")


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """
    Middleware generating unique trace parameters per request, timing API latencies,
    and recording request statistics in Prometheus metrics registries.
    """

    async def dispatch(self, request: Request, call_next) -> Response:
        start_time = time.perf_counter()

        # 1. Capture or generate correlation & request IDs
        corr_id = request.headers.get("X-Correlation-ID") or uuid.uuid4().hex
        req_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex

        # 2. Bind tracing context
        TelemetryTracer.set_context(correlation_id=corr_id, request_id=req_id)

        # 3. Process request
        response = Response("Internal Server Error", status_code=500)
        try:
            response = await call_next(request)
        except Exception as e:
            # Error tracking handles this, but log it here too
            API_ERROR_RATE.labels(endpoint=request.url.path, error_type=type(e).__name__).inc()
            raise e
        finally:
            duration = time.perf_counter() - start_time
            duration_ms = duration * 1000.0

            # 4. Record metrics
            endpoint = request.url.path
            method = request.method
            status_code = str(response.status_code)

            API_REQUEST_COUNT.labels(method=method, endpoint=endpoint, status=status_code).inc()
            API_LATENCY.labels(method=method, endpoint=endpoint).observe(duration)
            
            if response.status_code >= 400:
                API_ERROR_RATE.labels(endpoint=endpoint, error_type=f"HTTP_{status_code}").inc()

            # 5. structured log message
            ctx = TelemetryTracer.get_context()
            log_payload = {
                "correlation_id": ctx["correlation_id"],
                "request_id": ctx["request_id"],
                "trace_id": ctx["trace_id"],
                "method": method,
                "path": endpoint,
                "status_code": response.status_code,
                "duration_ms": round(duration_ms, 2)
            }
            logger.info(f"[REQUEST] {method} {endpoint} -> {status_code} | {log_payload}")

            # 6. Inject headers to response
            response.headers["X-Correlation-ID"] = corr_id
            response.headers["X-Request-ID"] = req_id

        return response
