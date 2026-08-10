import os
import json
import logging
from datetime import datetime
from typing import List, Dict, Any, Union

from backend.app.evaluation.groundedness import GroundednessEvaluator
from backend.app.evaluation.hallucination_detector import HallucinationDetector
from backend.app.evaluation.response_quality import ResponseQualityEvaluator
from backend.app.evaluation.latency_metrics import LatencyEvaluator
from backend.app.evaluation.cost_metrics import CostEvaluator

logger = logging.getLogger("codeatlas.evaluation")


class EvaluationRunner:
    """
    Orchestrates execution of the evaluation framework metrics and compiles
    formatted markdown/JSON reports for CI/CD checks.
    """

    @classmethod
    def run_evaluation(cls, test_cases: List[Dict[str, Any]], output_dir: str = "backend/app/evaluation/reports") -> Dict[str, Any]:
        os.makedirs(output_dir, exist_ok=True)
        
        records = []
        latencies = []
        total_cost = 0.0

        for idx, tc in enumerate(test_cases):
            query = tc.get("query", "")
            response = tc.get("response", "")
            contexts = tc.get("contexts", [])
            latency = tc.get("latency", None)
            input_tokens = tc.get("input_tokens", 0)
            output_tokens = tc.get("output_tokens", 0)
            model = tc.get("model", "gemini-1.5-flash")

            # Evaluate each metric
            groundedness = GroundednessEvaluator.evaluate(response, contexts)
            hallucination_rate = HallucinationDetector.detect(response, contexts)
            quality_score = ResponseQualityEvaluator.evaluate(response)

            if latency is not None:
                latencies.append(latency)

            cost = "not_evaluated"
            if input_tokens > 0 or output_tokens > 0:
                cost = CostEvaluator.calculate_cost(model, input_tokens, output_tokens)
                if isinstance(cost, float):
                    total_cost += cost

            # Safe context relevance calculation (rule-based metric)
            context_relevance = "not_evaluated"
            if query and contexts:
                query_words = set(re_words(query))
                context_words = set(re_words(" ".join(contexts)))
                overlap = len(query_words.intersection(context_words))
                context_relevance = float(overlap / max(1, len(query_words)))

            # Tool execution accuracy
            tool_accuracy = tc.get("tool_accuracy", "not_evaluated")

            records.append({
                "id": idx + 1,
                "query": query,
                "groundedness": groundedness,
                "hallucination_rate": hallucination_rate,
                "quality_score": quality_score,
                "latency": latency if latency is not None else "not_evaluated",
                "cost": cost,
                "context_relevance": context_relevance,
                "tool_accuracy": tool_accuracy
            })

        # Calculate averages
        avg_groundedness = cls._avg([r["groundedness"] for r in records])
        avg_hallucination = cls._avg([r["hallucination_rate"] for r in records])
        avg_quality = cls._avg([r["quality_score"] for r in records])
        avg_relevance = cls._avg([r["context_relevance"] for r in records])

        latency_report = LatencyEvaluator.evaluate(latencies)

        summary = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "total_samples": len(test_cases),
            "averages": {
                "groundedness": avg_groundedness,
                "hallucination_rate": avg_hallucination,
                "quality_score": avg_quality,
                "context_relevance": avg_relevance
            },
            "latency": latency_report,
            "total_estimated_cost_usd": total_cost,
            "test_cases": records
        }

        # Export JSON
        with open(os.path.join(output_dir, "evaluation_report.json"), "w", encoding="utf-8") as f:
            json.dump(summary, f, indent=2)

        # Export Markdown
        cls._export_markdown(summary, output_dir)

        return summary

    @staticmethod
    def _avg(vals: List[Any]) -> Union[float, str]:
        floats = [f for f in vals if isinstance(f, (int, float))]
        if not floats:
            return "not_evaluated"
        return float(sum(floats) / len(floats))

    @staticmethod
    def _export_markdown(summary: Dict[str, Any], output_dir: str) -> None:
        md = (
            "# Platform Evaluation Report\n\n"
            f"**Generated At**: {summary['timestamp']}\n"
            f"**Total Samples Evaluated**: {summary['total_samples']}\n"
            f"**Total Estimated Cost (USD)**: ${summary['total_estimated_cost_usd']:.6f}\n\n"
            "## Summary Metrics\n"
            f"- **Average Groundedness**: {summary['averages']['groundedness']}\n"
            f"- **Average Hallucination Rate**: {summary['averages']['hallucination_rate']}\n"
            f"- **Average Response Quality**: {summary['averages']['quality_score']}\n"
            f"- **Average Context Relevance**: {summary['averages']['context_relevance']}\n\n"
        )

        latency = summary["latency"]
        if isinstance(latency, dict):
            md += (
                "## Latency Profile (Seconds)\n"
                f"- **Mean**: {latency['mean']:.4f}s\n"
                f"- **p50**: {latency['p50']:.4f}s\n"
                f"- **p95**: {latency['p95']:.4f}s\n"
                f"- **p99**: {latency['p99']:.4f}s\n\n"
            )

        md += (
            "## Test Case Details\n"
            "| ID | Query | Groundedness | Hallucination Rate | Quality Score | Latency | Cost (USD) |\n"
            "| --- | --- | --- | --- | --- | --- | --- |\n"
        )
        for r in summary["test_cases"]:
            g = f"{r['groundedness']:.2f}" if isinstance(r['groundedness'], float) else r['groundedness']
            h = f"{r['hallucination_rate']:.2f}" if isinstance(r['hallucination_rate'], float) else r['hallucination_rate']
            q = f"{r['quality_score']:.2f}" if isinstance(r['quality_score'], float) else r['quality_score']
            lat = f"{r['latency']:.2f}s" if isinstance(r['latency'], float) else r['latency']
            cost = f"${r['cost']:.6f}" if isinstance(r['cost'], float) else r['cost']
            
            md += f"| {r['id']} | {r['query'][:40]}... | {g} | {h} | {q} | {lat} | {cost} |\n"

        with open(os.path.join(output_dir, "evaluation_report.md"), "w", encoding="utf-8") as f:
            f.write(md)


def re_words(text: str) -> List[str]:
    import re
    return re.findall(r'\w+', text.lower())
