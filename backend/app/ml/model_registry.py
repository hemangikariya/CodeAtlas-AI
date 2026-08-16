import os
import pickle
import json
import logging
from datetime import datetime
from typing import Dict, Any, List, Tuple, Optional

logger = logging.getLogger("codeatlas.ml")


class ModelRegistry:
    """
    Manages filesystem serialization, loading, and versioning
    of trained model pipelines and their metadata.
    """

    def __init__(self, base_dir: str = "backend/data/models"):
        project_root = os.path.abspath(
            os.path.join(os.path.dirname(__file__), "..", "..", "..")
        )

        if os.path.isabs(base_dir):
            self.base_dir = base_dir
        else:
            self.base_dir = os.path.join(project_root, base_dir)

        os.makedirs(self.base_dir, exist_ok=True)

    def _get_model_dir(self, model_name: str, version: str) -> str:
        return os.path.join(self.base_dir, model_name, version)

    def save_model(
        self,
        model_name: str,
        version: str,
        pipeline: Any,
        metadata: Dict[str, Any],
        metrics: Dict[str, Any],
    ) -> None:
        """
        Save model pipeline and associated metadata to disk.
        """

        model_dir = self._get_model_dir(model_name, version)
        os.makedirs(model_dir, exist_ok=True)

        # Model pipeline
        pkl_path = os.path.join(model_dir, "model.pkl")

        with open(pkl_path, "wb") as f:
            pickle.dump(pipeline, f)

        # Metadata
        meta_path = os.path.join(model_dir, "metadata.json")

        full_meta = {
            "model_name": model_name,
            "version": version,
            "created_at": datetime.utcnow().isoformat() + "Z",
            **metadata,
        }

        with open(meta_path, "w", encoding="utf-8") as f:
            json.dump(full_meta, f, indent=2)

        # Metrics
        metrics_path = os.path.join(model_dir, "metrics.json")

        with open(metrics_path, "w", encoding="utf-8") as f:
            json.dump(metrics, f, indent=2)

        # Feature schema
        schema_path = os.path.join(model_dir, "feature_schema.json")

        from backend.app.ml.dataset_builder import DatasetBuilder

        with open(schema_path, "w", encoding="utf-8") as f:
            json.dump(
                {"features": DatasetBuilder.FEATURE_COLS},
                f,
                indent=2,
            )

        logger.info(
            "Successfully registered model %s version %s",
            model_name,
            version,
        )

    def load_model(
        self,
        model_name: str,
        version: str,
    ) -> Tuple[Any, Dict[str, Any], Dict[str, Any]]:
        """
        Load model pipeline, metadata, and metrics.
        """

        model_dir = self._get_model_dir(model_name, version)

        pkl_path = os.path.join(model_dir, "model.pkl")
        meta_path = os.path.join(model_dir, "metadata.json")
        metrics_path = os.path.join(model_dir, "metrics.json")

        if not os.path.exists(pkl_path):
            raise FileNotFoundError(
                f"Model pipeline not found: {pkl_path}"
            )

        with open(pkl_path, "rb") as f:
            pipeline = pickle.load(f)

        metadata = {}

        if os.path.exists(meta_path):
            with open(meta_path, "r", encoding="utf-8") as f:
                metadata = json.load(f)

        metrics = {}

        if os.path.exists(metrics_path):
            with open(metrics_path, "r", encoding="utf-8") as f:
                metrics = json.load(f)

        return pipeline, metadata, metrics

    def list_versions(self, model_name: str) -> List[str]:
        path = os.path.join(self.base_dir, model_name)

        if not os.path.exists(path):
            return []

        return [
            directory
            for directory in os.listdir(path)
            if os.path.isdir(os.path.join(path, directory))
        ]

    def get_latest_version(
        self,
        model_name: str,
    ) -> Optional[str]:
        versions = self.list_versions(model_name)

        if not versions:
            return None

        versions.sort()
        return versions[-1]


# Singleton registry instance
model_registry = ModelRegistry()