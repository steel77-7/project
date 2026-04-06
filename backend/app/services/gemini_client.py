import json
import urllib.request
import urllib.error
from typing import List, Dict, Optional


class GeminiClient:
    def __init__(self, api_key: str, model: str = "gemini-1.5-flash-latest"):
        self.api_key = api_key
        self.model = model

    def _generate_with_model(
        self,
        model: str,
        contents: List[Dict],
        system_instruction: Optional[str] = None,
        timeout_seconds: int = 30,
    ) -> str:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
            f"?key={self.api_key}"
        )

        payload: Dict = {
            "contents": contents,
            "generationConfig": {
                "temperature": 0.8,
                "topP": 0.9,
                "maxOutputTokens": 512,
            },
        }

        if system_instruction:
            payload["systemInstruction"] = {"parts": [{"text": system_instruction}]}

        data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=data,
            headers={"Content-Type": "application/json"},
            method="POST",
        )

        try:
            with urllib.request.urlopen(req, timeout=timeout_seconds) as resp:
                raw = resp.read().decode("utf-8")
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8") if hasattr(e, "read") else ""
            raise RuntimeError(f"Gemini HTTPError {e.code}: {body}")
        except Exception as e:
            raise RuntimeError(f"Gemini request failed: {str(e)}")

        parsed = json.loads(raw)
        candidates = parsed.get("candidates") or []
        if not candidates:
            raise RuntimeError(f"Gemini returned no candidates: {raw[:500]}")

        content = candidates[0].get("content") or {}
        parts = content.get("parts") or []
        texts = [p.get("text") for p in parts if isinstance(p, dict) and p.get("text")]
        text = "\n".join(texts).strip()
        if not text:
            raise RuntimeError(f"Gemini returned empty text: {raw[:500]}")
        return text

    def generate(self, contents: List[Dict], system_instruction: Optional[str] = None, timeout_seconds: int = 30) -> str:
        # Try configured model first, then fall back.
        models_to_try = [self.model, "gemini-1.5-flash", "gemini-1.5-pro-latest"]
        last_error: Optional[Exception] = None

        for m in models_to_try:
            try:
                return self._generate_with_model(
                    model=m,
                    contents=contents,
                    system_instruction=system_instruction,
                    timeout_seconds=timeout_seconds,
                )
            except Exception as e:
                last_error = e

        raise RuntimeError(f"Gemini failed for all models: {str(last_error)}")
