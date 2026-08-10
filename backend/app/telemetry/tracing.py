import uuid
import time
import logging
from contextvars import ContextVar
from typing import Optional, Dict, Any

logger = logging.getLogger("codeatlas.telemetry")

# Context local storage for trace parameters
_trace_context: ContextVar[Dict[str, str]] = ContextVar(
    "trace_context",
    default={
        "correlation_id": "",
        "request_id": "",
        "trace_id": "",
        "span_id": ""
    }
)


class TracingSpan:
    """
    Context manager representing a trace span. Logs metrics and span boundaries.
    """

    def __init__(self, name: str, parent_span: Optional[str] = None):
        self.name = name
        self.span_id = uuid.uuid4().hex[:16]
        self.parent_span = parent_span
        self.start_time = 0.0

    def __enter__(self):
        self.start_time = time.perf_counter()
        ctx = _trace_context.get().copy()
        ctx["span_id"] = self.span_id
        _trace_context.set(ctx)
        
        logger.debug(
            f"[SPAN START] {self.name} | "
            f"trace_id={ctx['trace_id']} | "
            f"span_id={self.span_id} | "
            f"correlation_id={ctx['correlation_id']}"
        )
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        duration = (time.perf_counter() - self.start_time) * 1000
        ctx = _trace_context.get()
        status = "ERROR" if exc_type else "SUCCESS"
        
        log_msg = (
            f"[SPAN END] {self.name} | "
            f"duration={duration:.2f}ms | "
            f"status={status} | "
            f"trace_id={ctx['trace_id']} | "
            f"span_id={self.span_id}"
        )
        if exc_type:
            log_msg += f" | error={exc_val}"
            logger.error(log_msg)
        else:
            logger.info(log_msg)


class TelemetryTracer:
    """
    Public class managing transaction trace IDs, request mapping correlation,
    and distributed context propagation.
    """

    @staticmethod
    def get_context() -> Dict[str, str]:
        return _trace_context.get()

    @staticmethod
    def set_context(correlation_id: str, request_id: str, trace_id: Optional[str] = None) -> None:
        _trace_context.set({
            "correlation_id": correlation_id,
            "request_id": request_id,
            "trace_id": trace_id or uuid.uuid4().hex,
            "span_id": ""
        })

    @staticmethod
    def start_span(name: str) -> TracingSpan:
        current_span = _trace_context.get().get("span_id", None)
        return TracingSpan(name, parent_span=current_span)
