from locust import HttpUser, task, between


class CodeAtlasLoadTester(HttpUser):
    """
    Simulates concurrent enterprise users querying metrics and utilizing CodeAtlas API.
    """

    wait_time = between(1, 4)
    token = None
    headers = {}

    def on_start(self):
        # Obtain auth credentials
        self.token = "mock-production-token-1234"
        self.headers = {"Authorization": f"Bearer {self.token}"}

    @task(3)
    def query_live_and_metrics(self):
        self.client.get("/live")
        self.client.get("/ready")

    @task(2)
    def trigger_repository_search(self):
        self.client.post(
            "/api/v1/ai/search",
            json={"query": "find class user controller", "limit": 5},
            headers=self.headers
        )

    @task(1)
    def trigger_copilot_analysis(self):
        self.client.post(
            "/api/v1/copilot/repository-explainer",
            json={
                "repository_id": "00000000-0000-0000-0000-000000000000",
                "snapshot_id": "00000000-0000-0000-0000-000000000000",
                "query": "explain class structure",
                "export_format": "markdown"
            },
            headers=self.headers
        )

    @task(2)
    def query_ml_prediction(self):
        self.client.post(
            "/api/v1/ml/maintainability",
            json={
                "repository_id": "00000000-0000-0000-0000-000000000000",
                "snapshot_id": "00000000-0000-0000-0000-000000000000"
            },
            headers=self.headers
        )
