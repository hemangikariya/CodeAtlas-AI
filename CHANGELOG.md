# Changelog

All notable changes to the CodeAtlas AI platform will be documented in this file. The project adheres to Semantic Versioning principles.

---

## [1.0.0] - 2026-08-10

### Added
- **Observability Stack**: Implemented Prometheus metrics telemetry exporter (`/metrics`) and JSON structured log formatting.
- **Trace Context**: Added context-local distributed transaction tracing (correlation IDs, request IDs, span IDs).
- **Probes**: Configured active liveness (`/live`), readiness (`/ready`), and detailed `/health` endpoints.
- **Evaluation Engine**: Added offline rule-based evaluation metrics for groundedness, hallucination detection, response quality, and token cost estimations.
- **Docker Compose**: Added multi-stage rootless Docker container setups and compose templates.
- **Kubernetes**: Created deployments, ingress configurations, secrets mapping, and horizontal scaling manifests.
- **CI/CD Workflows**: Configured GHA pipelines for linting, test suites run, security audits (Bandit, pip-audit), and release packaging.
- **Load Testing**: Implemented Locust user-simulation stress testing scripts.

## [0.4.0] - 2026-08-03

### Added
- **Predictive ML engine**: Integrated classical Machine Learning algorithms (Random Forest) predicting maintainability index, bug risk, complexity, and repository health.
- **Feature Extractor**: Extracts 27 AST-derived, static, and graph-structure metrics.
- **Feature Store**: Implemented serialized local disk caching.
- **Training Pipeline**: Added cross-validation reports, scaler Normalizers, and synthetic datasets seeds for cold starts.

## [0.3.0] - 2026-06-15

### Added
- **Multi-Agent Core**: Added planner orchestration loops, task routing, safety guardrails validation, and response synthesis modules.
- **MCP Registry**: Built Model Context Protocol tool executor and validator pipelines.
- **Engineering Copilot**: Mounted generative generator templates (ADRs explainer, Developer onboarding guides, Refactoring advisory plans, test plan suites creator).

## [0.2.0] - 2026-05-10

### Added
- **Static Ingestion**: Implemented Tree-sitter ast tree parser plugins for Python and Javascript code bases.
- **Knowledge Layer**: Integrated pgvector storage, HNSW indices, hybrid retrieval queries (vector + graph), and Graph traverser engine.

## [0.1.0-alpha] - 2026-07-31

### Added
- **Architecture Freeze**: Complete architectural specifications and blueprints generated inside the `docs/` workspace directory.
