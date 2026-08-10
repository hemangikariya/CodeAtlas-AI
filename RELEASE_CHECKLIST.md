# Release Checklist — CodeAtlas AI v1.0.0

Use this checklist to verify production gates prior to tagging and launching a release.

- [ ] **Full test suite passed**
  - All unit/integration tests running via `pytest` succeed with zero errors.
- [ ] **Coverage generated**
  - XML coverage reports generated and uploaded to artifacts.
- [ ] **Security scan completed**
  - Run `bandit -r backend/app` and assert zero high-severity issues.
- [ ] **Dependency scan completed**
  - Run `pip-audit -r backend/requirements.txt` to verify dependencies.
- [ ] **Docker build verified**
  - Multi-stage rootless backend and Nginx frontend images compile successfully.
- [ ] **Docker Compose verified**
  - Both development and production composer templates load cleanly with active database health checks.
- [ ] **Kubernetes manifests validated**
  - Check k8s directory deployments, service maps, ingress parameters, and autoscale configs.
- [ ] **API documentation verified**
  - OpenAPI and Swagger routers are live and documented.
- [ ] **Observability verified**
  - Confirm requests middleware binds correlation parameters and handles exception tracebacks.
- [ ] **Health endpoints verified**
  - Test `/live`, `/ready`, and `/metrics` (Prometheus) endpoints.
- [ ] **Evaluation framework verified**
  - Assert groundedness and hallucination calculations run successfully.
- [ ] **Load testing executed or explicitly marked not_run**
  - Locust stress tests are run or reported.
- [ ] **README updated**
  - Enforce "Hybrid Retrieval (Vector Search + Knowledge Graph)" architectural details.
- [ ] **Changelog updated**
  - Document all Phase 1-7 version releases.
- [ ] **Version updated**
  - Check version strings in main configuration and API version endpoints.
- [ ] **Git tag prepared**
  - Run `git tag -a v1.0.0 -m "Release v1.0.0"`
