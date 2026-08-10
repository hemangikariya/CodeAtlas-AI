import os


class FeatureFlags:
    """
    Feature flags manager resolving capability permissions from environment configurations.
    """

    @property
    def enable_ai(self) -> bool:
        return os.environ.get("ENABLE_AI", "true").lower() == "true"

    @property
    def enable_ml(self) -> bool:
        return os.environ.get("ENABLE_ML", "true").lower() == "true"

    @property
    def enable_copilot(self) -> bool:
        return os.environ.get("ENABLE_COPILOT", "true").lower() == "true"

    @property
    def enable_graph(self) -> bool:
        return os.environ.get("ENABLE_GRAPH", "true").lower() == "true"

    @property
    def enable_evals(self) -> bool:
        return os.environ.get("ENABLE_EVALS", "true").lower() == "true"


# Singleton feature flags instance
feature_flags = FeatureFlags()
