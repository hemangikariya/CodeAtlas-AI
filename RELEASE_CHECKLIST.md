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
- [ ] **Local Python Environment verified**
  - Verify that the active virtual environment successfully activates and runs on the host system.
- [ ] **Native service connectivity verified**
  - Confirm database connection and cache accessibility to Postgres + pgvector and Redis.
- [ ] **Frontend compile verified**
  - Vite asset bundler successfully compiles production client files.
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
