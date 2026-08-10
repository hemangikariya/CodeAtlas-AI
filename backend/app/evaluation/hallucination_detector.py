import re
from typing import List, Union

class HallucinationDetector:
    """
    Scans the response for identifiers, filenames, and class structures, 
    and checks if they exist in the contexts, detecting possible hallucinations.
    """

    @staticmethod
    def detect(response: str, contexts: List[str]) -> Union[float, str]:
        if not response or not contexts:
            return "not_evaluated"

        # Regex for standard identifiers: snake_case, camelCase, filenames, or symbols
        symbols = set(re.findall(r'[a-zA-Z_][a-zA-Z0-9_\.]+\.[a-zA-Z]+|[a-zA-Z_][a-zA-Z0-9_]{4,}', response))
        # Exclude standard language keywords or short symbols
        exclusions = {"import", "class", "return", "define", "function", "const", "default", "export"}
        symbols = {sym for sym in symbols if sym.lower() not in exclusions}

        if not symbols:
            return 0.0  # 0% hallucination rate

        joined_context = " ".join(contexts)
        hallucinated_symbols = []

        for sym in symbols:
            if sym not in joined_context:
                hallucinated_symbols.append(sym)

        # Hallucination rate = count of missing symbols / total symbols
        return float(len(hallucinated_symbols) / len(symbols))
