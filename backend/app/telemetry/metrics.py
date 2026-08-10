from prometheus_client import Counter, Histogram, Gauge, Registry, CollectorRegistry

# Create a custom registry to avoid default python process metrics if desired,
# but we will use the standard prometheus registry or a shared custom registry.
REGISTRY = CollectorRegistry()

# 1. API request metrics
API_REQUEST_COUNT = Counter(
    "codeatlas_api_requests_total",
    "Total count of HTTP requests served by the API",
    ["method", "endpoint", "status"],
    registry=REGISTRY
)

API_LATENCY = Histogram(
    "codeatlas_api_request_duration_seconds",
    "HTTP request latency in seconds",
    ["method", "endpoint"],
    registry=REGISTRY
)

API_ERROR_RATE = Counter(
    "codeatlas_api_errors_total",
    "Total count of API errors",
    ["endpoint", "error_type"],
    registry=REGISTRY
)

# 2. LLM Gateway metrics
LLM_REQUEST_COUNT = Counter(
    "codeatlas_llm_requests_total",
    "Total count of requests sent to the LLM Provider Gateway",
    ["provider", "model"],
    registry=REGISTRY
)

LLM_LATENCY = Histogram(
    "codeatlas_llm_request_duration_seconds",
    "LLM Provider API request latency",
    ["provider", "model"],
    registry=REGISTRY
)

LLM_TOKEN_USAGE = Counter(
    "codeatlas_llm_tokens_total",
    "Total tokens consumed by LLM requests",
    ["provider", "model", "token_type"],  # token_type: prompt, completion
    registry=REGISTRY
)

LLM_ESTIMATED_COST = Counter(
    "codeatlas_llm_cost_usd_total",
    "Estimated total cost of LLM queries in USD",
    ["provider", "model"],
    registry=REGISTRY
)

# 3. Repository processing metrics
REPO_INDEXING_DURATION = Histogram(
    "codeatlas_repo_indexing_duration_seconds",
    "Duration of repository snapshot indexing in seconds",
    registry=REGISTRY
)

EMBEDDING_GEN_DURATION = Histogram(
    "codeatlas_embedding_generation_duration_seconds",
    "Duration of vector embedding generation runs",
    registry=REGISTRY
)

# 4. Knowledge search metrics
HYBRID_RETRIEVAL_LATENCY = Histogram(
    "codeatlas_hybrid_retrieval_duration_seconds",
    "Latency of Hybrid Retrieval operations",
    registry=REGISTRY
)

GRAPH_TRAVERSAL_LATENCY = Histogram(
    "codeatlas_graph_traversal_duration_seconds",
    "Latency of Knowledge Graph traversal algorithms",
    registry=REGISTRY
)

# 5. Feature metrics
COPILOT_LATENCY = Histogram(
    "codeatlas_copilot_generation_duration_seconds",
    "Latency of Engineering Copilot generation jobs",
    ["generator"],
    registry=REGISTRY
)

ML_PREDICTION_LATENCY = Histogram(
    "codeatlas_ml_prediction_duration_seconds",
    "Latency of Machine Learning predictions",
    ["prediction_type"],
    registry=REGISTRY
)

# 6. Celery worker tasks
CELERY_TASK_DURATION = Histogram(
    "codeatlas_celery_task_duration_seconds",
    "Celery background task execution duration",
    ["task_name"],
    registry=REGISTRY
)

CELERY_FAILURES = Counter(
    "codeatlas_celery_task_failures_total",
    "Total count of failed Celery worker tasks",
    ["task_name"],
    registry=REGISTRY
)

# 7. Cache hits/misses
CACHE_OPERATIONS = Counter(
    "codeatlas_cache_operations_total",
    "Total cache hit and miss events",
    ["cache_type", "result"],  # result: hit, miss
    registry=REGISTRY
)
