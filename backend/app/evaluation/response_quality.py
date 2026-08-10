from typing import Union

class ResponseQualityEvaluator:
    """
    Evaluates markdown formatting structures, syntax blocks, and output size quality.
    """

    @staticmethod
    def evaluate(response: str) -> Union[float, str]:
        if not response:
            return "not_evaluated"

        score = 1.0

        # Heuristic 1: Length penalty (must be informative)
        if len(response) < 50:
            score -= 0.4
        elif len(response) < 150:
            score -= 0.2

        # Heuristic 2: Markdown structural elements
        has_headers = "#" in response
        has_code_block = "```" in response
        has_lists = "-" in response or "*" in response or any(f"{i}." in response for i in range(10))

        # Penalize if it lacks formatting structure
        if not (has_headers or has_code_block or has_lists):
            score -= 0.3

        # Heuristic 3: Lacks default failure messages
        lowered = response.lower()
        if "i don't know" in lowered or "unable to answer" in lowered or "internal error" in lowered:
            score -= 0.5

        return float(max(0.0, score))
