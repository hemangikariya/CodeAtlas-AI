import os
import logging
from typing import Optional

logger = logging.getLogger("codeatlas.security")


class SecretManager:
    """
    Manages secure retrieval of credentials, falling back from environment variables
    to Docker Secrets filesystem mounts (/run/secrets/*) or Kubernetes secret files.
    """

    @staticmethod
    def get_secret(key: str, default: Optional[str] = None) -> Optional[str]:
        # 1. Resolve from standard env variables (.env, system-wide, or k8s env injection)
        val = os.environ.get(key)
        if val is not None:
            return val

        # 2. Try to resolve from Docker Secrets mount path
        docker_secret_path = f"/run/secrets/{key.lower()}"
        if os.path.exists(docker_secret_path):
            try:
                with open(docker_secret_path, "r", encoding="utf-8") as f:
                    return f.read().strip()
            except Exception as e:
                logger.error(f"Failed to read Docker Secret file '{key}': {str(e)}")

        return default
