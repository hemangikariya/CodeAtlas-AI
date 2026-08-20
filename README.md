# CodeAtlas AI

> AI-Powered Software Engineering Intelligence Platform

![Status](https://img.shields.io/badge/Status-v1.0.0%20Ready-green)
![Python](https://img.shields.io/badge/Python-3.12+-3776AB)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688)
![React](https://img.shields.io/badge/React-19-61DAFB)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791)
![License](https://img.shields.io/badge/License-MIT-green)

---

## Project Overview

CodeAtlas AI is an enterprise-grade AI Engineering platform designed to analyze, document, and predict software repository metrics. By combining deterministic **Static Analysis**, multi-agent **AI Reasoning**, and predictive **Machine Learning** models, CodeAtlas AI maps source code structures into a high-density knowledge base, empowering developers with advanced architectural insights.

---

## System Abstractions & Terminology

To preserve clear architectural boundaries, the platform enforces strict separation between the following layers:

### 1. Static Analysis (Deterministic)
Analyzes code constructs deterministically without generative engines:
- Tree-sitter AST parsing.
- Raw code complexity metrics.
- Dependency extraction and folder depth analysis.

### 2. AI (Generative & Reasoning)
Combines LLM intelligence and semantic mapping:
- **Hybrid Retrieval (Vector Search + Knowledge Graph)** to ground responses.
- Repository Chat and Multi-Agent planning loops.
- Model Context Protocol (MCP) tool registrations.
- **Engineering Copilot**: Auto-generates ADRs, Test Plans, and Developer Onboarding Guides.

### 3. ML (Predictive Scoring)
Utilizes classical scikit-learn Random Forest models (never calling LLMs directly):
- Code Maintainability Indexing (0-100 regressor).
- Bug Risk Probability (classifier).
- Complexity forecasts.
- Aggregate Repository Health Indexing.

---

## Core System Architecture

```
                                  +------------------+
                                  |   React Client   |
                                  +------------------+
                                           │ (HTTP/WS)
                                           ▼
                                  +------------------+
                                  | FastAPI Gateway  | <---> Prometheus (/metrics)
                                  +------------------+
                                           │
         ┌─────────────────────────────────┼─────────────────────────────────┐
         │ (Database Queries)              │ (Async Events)                  │ (AI Routing)
         ▼                                 ▼                                 ▼
+──────────────────+              +──────────────────+              +──────────────────+
|  PostgreSQL DB   |              |  Workflow Broker |              |    AI Gateway    |
| (pgvector HNSW)  |              |  (Redis/Celery)  |              |    & Registry    |
+──────────────────+              +──────────────────+              +──────────────────+
```

---

## Technical Stack

* **Frontend**: React 19, Vanilla CSS, Vite
* **Backend**: Python 3.12, FastAPI 0.115, SQLAlchemy, Pydantic v2
* **Storage & Indexing**: PostgreSQL 16 (using pgvector extension)
* **ML Engines**: Scikit-Learn, Pandas, NumPy
* **Observability & Telemetry**: Prometheus Client, OpenTelemetry console tracer
* **Workflow Engine**: Redis 7, Celery setup configuration

---

## Observability, Telemetry & Evaluation

CodeAtlas AI v1.0.0 integrates enterprise observability out of the box:

- **Prometheus Metrics**: Exposes HTTP request counts, endpoint latencies, LLM token usages, and ML prediction durations via `GET /metrics`.
- **Structured Logging**: Generates unified JSON log output containing correlation IDs, request IDs, and operation durations, supporting local log rotation.
- **Distributed Tracing**: Implements a provider-agnostic local console exporter capturing span scopes from routing to knowledge vector search.
- **Health Probes**: Mounted `GET /live`, `GET /ready`, and `GET /health` endpoints validating database, Redis, and ML Model Registry directory statuses.
- **Evaluation Suite**: Runs groundedness checks, hallucination symbol detection, and response quality scoring offline without paid LLM calls.

---

## Installation & Setup

### Local Quickstart
Run the automated environment installer:
- **Windows (PowerShell)**: `powershell -ExecutionPolicy Bypass -File .\setup.ps1`
- **Linux/macOS (Shell)**: `chmod +x setup.sh && ./setup.sh`

### Local Native Running

Ensure you have the following prerequisites installed locally on your machine:
- **Python**: 3.12+
- **PostgreSQL**: 16+ (with the `pgvector` extension installed and enabled)
- **Redis**: 7+
- **Node.js**: 20+

#### 1. Setup Environment
Ensure your local PostgreSQL and Redis servers are running.
Copy the configuration example and specify keys:
```bash
cp .env.example .env
```
Ensure `DATABASE_URL` and `REDIS_URL` point to `localhost`.

#### 2. Run Database Migrations
Activate the virtual environment and apply Alembic migrations:
```bash
cd backend
$env:PYTHONPATH="D:\CodeAtlas AI"
.\venv\Scripts\activate
alembic upgrade head
```

#### 3. Start Backend Services
Launch the FastAPI development server:
```bash
uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

#### 4. Start Frontend Client
Install packages and start the Vite dev server:
```bash
cd ../frontend
npm install
npm run dev
```
Open `http://localhost:5173` to access the portal.

---

## API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/live` | Liveness check verifying process status. |
| `GET` | `/ready` | Readiness check verifying database, Redis, and registries. |
| `GET` | `/metrics` | Exposes Prometheus telemetry variables. |
| `POST` | `/api/v1/auth/login` | Authenticates developers and returns JWT. |
| `POST` | `/api/v1/projects` | Creates workspace projects. |
| `POST` | `/api/v1/ai/chat` | Queries the repository multi-agent loop. |
| `POST` | `/api/v1/ml/maintainability` | Forecasts codebase maintainability score. |

---

## Documentation Links

1. [Product Requirements](file:///d:/CodeAtlas%20AI/docs/1_product_requirements.md): Scopes and success metrics.
2. [System Blueprint](file:///d:/CodeAtlas%20AI/docs/2_system_architecture.md): Decoupled microservices architecture.
3. [Agent & MCP Design](file:///d:/CodeAtlas%20AI/docs/3_agent_mcp_architecture.md): Multi-agent planning and tools execution.
4. [Knowledge Layer DDL](file:///d:/CodeAtlas%20AI/docs/4_knowledge_layer_schema.md): Vector stores and Graph structures.
5. [API Specs](file:///d:/CodeAtlas%20AI/docs/5_api_event_design.md): Ingestion pipelines and endpoints.
6. [Operations Guide](file:///d:/CodeAtlas%20AI/docs/6_development_operations.md): Setup, configuration, and developer onboarding.
7. [ML Layer Design](file:///d:/CodeAtlas%20AI/docs/7_machine_learning_layer.md): Feature engineering and training pipelines.

---

## Testing

Run the complete validation test suite:
```bash
cd backend
$env:PYTHONPATH="d:\CodeAtlas AI"; .\venv\Scripts\pytest
```

---

## License

CodeAtlas AI is distributed under the MIT License. See [LICENSE](file:///d:/CodeAtlas%20AI/LICENSE) for details.
