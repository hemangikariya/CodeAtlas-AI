import numpy as np
from typing import List, Dict, Any, Union

class LatencyEvaluator:
    """
    Analyzes list of execution durations, exporting latency percentiles (p50, p95, p99).
    """

    @staticmethod
    def evaluate(latencies: List[float]) -> Union[Dict[str, float], str]:
        if not latencies:
            return "not_evaluated"

        return {
            "mean": float(np.mean(latencies)),
            "min": float(np.min(latencies)),
            "max": float(np.max(latencies)),
            "p50": float(np.percentile(latencies, 50)),
            "p95": float(np.percentile(latencies, 95)),
            "p99": float(np.percentile(latencies, 99))
        }
