import pytest
import json
import logging
from httpx import AsyncClient
from fastapi import FastAPI, Request
from prometheus_client import generate_latest

# Telemetry
from backend.app.telemetry.tracing import TelemetryTracer, TracingSpan
from backend.app.telemetry.metrics import API_REQUEST_COUNT, REGISTRY
from backend.app.core.logging import JSONFormatter
from backend.app.core.rate_limiter import limiter, RateLimit

# Evaluation
from backend.app.evaluation.groundedness import GroundednessEvaluator
from backend.app.evaluation.hallucination_detector import HallucinationDetector
from backend.app.evaluation.response_quality import ResponseQualityEvaluator
from backend.app.evaluation.cost_metrics import CostEvaluator
from backend.app.evaluation.latency_metrics import LatencyEvaluator
from backend.app.evaluation.evaluation_runner import EvaluationRunner
from backend.app.evaluation.benchmark_runner import BenchmarkRunner


def test_structured_logging_formatter():
    formatter = JSONFormatter()
    record = logging.LogRecord(
        name="test_logger",
        level=logging.INFO,
        pathname="test.py",
        lineno=10,
        msg="Test logging message",
        args=(),
        exc_info=None
    )
    TelemetryTracer.set_context(correlation_id="corr-123", request_id="req-456")
    formatted = formatter.format(record)
    data = json.loads(formatted)
    
    assert data["level"] == "INFO"
    assert data["message"] == "Test logging message"
    assert data["correlation_id"] == "corr-123"
    assert data["request_id"] == "req-456"


def test_trace_span_context():
    TelemetryTracer.set_context(correlation_id="c-789", request_id="r-012")
    with TelemetryTracer.start_span("test_span") as span:
        ctx = TelemetryTracer.get_context()
        assert ctx["span_id"] == span.span_id
        assert ctx["correlation_id"] == "c-789"


def test_prometheus_metrics():
    # Record test metric
    API_REQUEST_COUNT.labels(method="GET", endpoint="/test-endpoint", status="200").inc()
    metrics_data = generate_latest(REGISTRY).decode("utf-8")
    assert "codeatlas_api_requests_total" in metrics_data


def test_rate_limiter_in_memory():
    limiter.history.clear()
    
    # Check limit boundaries (allow max 2 requests in 60 seconds)
    limiter.check_rate_limit("test_client", 2, 60)
    limiter.check_rate_limit("test_client", 2, 60)
    
    with pytest.raises(Exception) as excinfo:
        limiter.check_rate_limit("test_client", 2, 60)
    
    assert "429" in str(excinfo.value) or "Rate limit exceeded" in str(excinfo.value)


def test_evaluation_metrics():
    # Groundedness Check
    contexts = ["The main algorithm uses depth-first search for graph traversal."]
    response = "We will use depth-first search to traverse the graph nodes."
    groundedness = GroundednessEvaluator.evaluate(response, contexts)
    assert isinstance(groundedness, float)
    assert groundedness > 0.5

    # Hallucination Check
    hallucination = HallucinationDetector.detect("We will execute BFS search.", contexts)
    assert isinstance(hallucination, float)
    assert hallucination > 0.0  # BFS is hallucinated since DFS is in contexts

    # Response Quality
    quality = ResponseQualityEvaluator.evaluate("Trivial.")
    assert isinstance(quality, float)
    assert quality < 0.6  # Short answer penalty

    # Cost Calculation
    cost = CostEvaluator.calculate_cost("gemini-1.5-pro", 100_000, 50_000)
    assert isinstance(cost, float)
    assert cost > 0.0


@pytest.mark.asyncio
async def test_platform_health_endpoints(client: AsyncClient):
    # Test Liveness GET request
    live_resp = await client.get("/live")
    assert live_resp.status_code == 200
    assert live_resp.json() == {"status": "alive"}

    # Test Version GET request
    ver_resp = await client.get("/version")
    assert ver_resp.status_code == 200
    assert ver_resp.json()["version"] == "1.0.0"

    # Test Prometheus metrics endpoint
    metrics_resp = await client.get("/metrics")
    assert metrics_resp.status_code == 200
    assert "codeatlas_api_requests_total" in metrics_resp.text
