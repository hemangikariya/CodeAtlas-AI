import logging
from typing import Any, Optional

logger = logging.getLogger("codeatlas.telemetry")


class ConsoleSpan:
    """
    Mock OpenTelemetry Span for local console exporter demonstration.
    """

    def __init__(self, name: str):
        self.name = name

    def __enter__(self):
        logger.debug(f"[OTel Span Start] {self.name}")
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        status = "Failed" if exc_type else "Ok"
        logger.debug(f"[OTel Span End] {self.name} Status: {status}")


class OpenTelemetryTracer:
    """
    OpenTelemetry provider wrapper class. Console exporter fallback enabled by default.
    """

    def __init__(self, service_name: str = "codeatlas-backend"):
        self.service_name = service_name
        logger.info(f"Initialized OpenTelemetry tracer provider for '{service_name}'")

    def start_span(self, name: str) -> ConsoleSpan:
        return ConsoleSpan(name)


# Singleton provider
otel_tracer = OpenTelemetryTracer()
