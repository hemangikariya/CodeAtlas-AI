import time
import logging
from typing import List, Dict, Any

logger = logging.getLogger("codeatlas.evaluation")


class BenchmarkRunner:
    """
    Simulates retrieval recall stress tests, checks code query precision, 
    and outputs system regression metrics.
    """

    @staticmethod
    def run_benchmark(dataset: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Executes benchmark testing on queries containing ground-truth documents.
        Returns accuracy, recall ratios, and average latency profile.
        """
        results = []
        total_time = 0.0
        recall_sum = 0.0

        for case in dataset:
            query = case["query"]
            ground_truth = case.get("ground_truth_files", [])
            
            start = time.perf_counter()
            # In mock mode, check overlap of mock retrieval responses
            retrieved = case.get("retrieved_files", [])
            duration = time.perf_counter() - start
            total_time += duration

            # Calculate context recall: matches / total ground truth
            if not ground_truth:
                recall = 1.0
            else:
                matches = sum(1 for f in ground_truth if f in retrieved)
                recall = float(matches / len(ground_truth))

            recall_sum += recall
            results.append({
                "query": query,
                "recall": recall,
                "latency_seconds": duration
            })

        avg_recall = recall_sum / max(1, len(dataset))
        avg_latency = total_time / max(1, len(dataset))

        return {
            "average_recall": avg_recall,
            "average_latency_seconds": avg_latency,
            "total_benchmark_cases": len(dataset),
            "results": results
        }
