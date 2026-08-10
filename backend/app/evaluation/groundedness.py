import re
from typing import List, Union

class GroundednessEvaluator:
    """
    Offline metric evaluator determining if generated response facts overlap with
    and are grounded in retrieved source context chunks.
    """

    @staticmethod
    def evaluate(response: str, contexts: List[str]) -> Union[float, str]:
        if not response or not contexts:
            return "not_evaluated"

        # Normalize texts
        joined_context = " ".join(contexts).lower()
        sentences = [s.strip() for s in re.split(r'[.!?\n]', response) if len(s.strip()) > 10]
        
        if not sentences:
            return 1.0

        grounded_count = 0
        for sent in sentences:
            # Simple keyword matching heuristic: count overlap of words > 4 chars
            words = [w.lower() for w in re.findall(r'\w+', sent) if len(w) > 4]
            if not words:
                grounded_count += 1
                continue

            matches = sum(1 for word in words if word in joined_context)
            ratio = matches / len(words)
            if ratio >= 0.4:  # Threshold for groundedness overlap
                grounded_count += 1

        return float(grounded_count / len(sentences))
