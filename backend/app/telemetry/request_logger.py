import time
import uuid
import logging
from backend.app.telemetry.tracing import TelemetryTracer
from backend.app.telemetry.metrics import (
    API_REQUEST_COUNT,
    API_LATENCY,
    API_ERROR_RATE
)

logger = logging.getLogger("codeatlas.request")


class RequestLoggingMiddleware:
    """
    Standard ASGI middleware timing requests and logging structured correlation parameters,
    bypassing BaseHTTPMiddleware to avoid test hangs.
    """

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        start_time = time.perf_counter()

        # Extract correlation / request IDs
        headers_dict = {k.lower(): v for k, v in scope.get("headers", [])}
        corr_id = headers_dict.get(b"x-correlation-id", b"").decode("utf-8") or uuid.uuid4().hex
        req_id = headers_dict.get(b"x-request-id", b"").decode("utf-8") or uuid.uuid4().hex

        TelemetryTracer.set_context(correlation_id=corr_id, request_id=req_id)

        method = scope.get("method", "GET")
        path = scope.get("path", "/")

        status_code = [500]

        async def send_wrapper(message):
            if message["type"] == "http.response.start":
                status_code[0] = message["status"]
                # Append headers
                headers_list = list(message.get("headers", []))
                headers_list.append((b"X-Correlation-ID", corr_id.encode("utf-8")))
                headers_list.append((b"X-Request-ID", req_id.encode("utf-8")))
                message["headers"] = headers_list
            await send(message)

        try:
            await self.app(scope, receive, send_wrapper)
        except Exception as e:
            API_ERROR_RATE.labels(endpoint=path, error_type=type(e).__name__).inc()
            raise e
        finally:
            duration = time.perf_counter() - start_time
            duration_ms = duration * 1000.0
            status = str(status_code[0])

            API_REQUEST_COUNT.labels(method=method, endpoint=path, status=status).inc()
            API_LATENCY.labels(method=method, endpoint=path).observe(duration)

            if status_code[0] >= 400:
                API_ERROR_RATE.labels(endpoint=path, error_type=f"HTTP_{status}").inc()

            ctx = TelemetryTracer.get_context()
            log_payload = {
                "correlation_id": ctx["correlation_id"],
                "request_id": ctx["request_id"],
                "trace_id": ctx["trace_id"],
                "method": method,
                "path": path,
                "status_code": status_code[0],
                "duration_ms": round(duration_ms, 2)
            }
            logger.info(f"[REQUEST] {method} {path} -> {status} | {log_payload}")
