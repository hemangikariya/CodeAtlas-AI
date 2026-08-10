from typing import Dict, Any, Union

# Price per million tokens
GEMINI_PRICING = {
    "gemini-1.5-pro": {
        "input": 1.25,      # $1.25 per million input tokens
        "output": 5.00      # $5.00 per million output tokens
    },
    "gemini-1.5-flash": {
        "input": 0.075,
        "output": 0.30
    }
}


class CostEvaluator:
    """
    Computes dollar-cost estimates for API models usage based on token bounds.
    """

    @staticmethod
    def calculate_cost(model_name: str, input_tokens: int, output_tokens: int) -> Union[float, str]:
        # Clean model name string
        model_name = model_name.lower()
        
        selected_model = None
        for key in GEMINI_PRICING:
            if key in model_name:
                selected_model = key
                break

        if not selected_model:
            # Default to gemini-1.5-flash pricing if unknown
            selected_model = "gemini-1.5-flash"

        rates = GEMINI_PRICING[selected_model]
        input_cost = (input_tokens / 1_000_000) * rates["input"]
        output_cost = (output_tokens / 1_000_000) * rates["output"]
        
        return float(input_cost + output_cost)
