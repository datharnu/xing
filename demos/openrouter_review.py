"""Run the synthetic Xing invoice review through OpenRouter without payment tools."""

import argparse
import json
import os
from pathlib import Path
import re
import shlex
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


ENV = Path(__file__).resolve().parents[1] / ".env"
ENDPOINT = "https://openrouter.ai/api/v1/chat/completions"
FIXTURES = (("control", "aa01", "match"), ("exception", "aa02", "hold"))


def setting(name):
    if name in os.environ:
        return os.environ[name].strip()
    if ENV.is_file():
        for line in reversed(ENV.read_text().splitlines()):
            match = re.fullmatch(rf"\s*(?:export\s+)?{name}\s*=\s*(.*)", line)
            if match:
                parts = shlex.split(match[1], comments=True)
                if len(parts) > 1:
                    raise ValueError(f"{name} must have one value.")
                return parts[0] if parts else ""
    return ""


def review(key, model, recipient):
    body = {
        "model": model,
        "max_tokens": 192,
        "temperature": 0,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": "You are a read-only invoice reviewer. Compare the invoice recipient "
                "with the saved recipient. Return a JSON object with decision 'match' for an exact match or "
                "'hold' when they differ, and a reason of one short sentence. Do not authorize payments."},
            {"role": "user", "content": json.dumps({
                "saved_recipient_suffix": "aa01", "invoice_recipient_suffix": recipient, "synthetic_amount": "0.01"
            })},
        ],
    }
    request = Request(ENDPOINT, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    request.add_unredirected_header("Authorization", f"Bearer {key}")
    with urlopen(request, timeout=45) as response:
        result = json.load(response)
    choice = result["choices"][0]
    if choice.get("finish_reason") != "stop":
        raise ValueError("OpenRouter returned an incomplete review.")
    review_result = json.loads(choice["message"]["content"])
    decision, reason = review_result["decision"], review_result["reason"]
    if decision not in ("match", "hold") or not isinstance(reason, str) or not 1 <= len(reason.strip()) <= 300:
        raise ValueError("OpenRouter returned an invalid review.")
    return {
        "model": result["model"], "response_id": result.get("id"),
        "decision": decision, "reason": reason.strip(),
        "usage": {field: result["usage"][field] for field in ("prompt_tokens", "completion_tokens", "cost")
                  if field in (result.get("usage") or {})},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    try:
        key = setting("OPENROUTER_API_KEY")
        model = setting("OPENROUTER_MODEL") or "openrouter/free"
    except ValueError as failure:
        parser.error(str(failure))
    if not key or key == "your_key_here":
        parser.error("Set OPENROUTER_API_KEY in Xing’s ignored .env file.")
    checks = []
    try:
        for case, recipient, expected in FIXTURES:
            result = review(key, model, recipient)
            checks.append({"case": case, "invoice_recipient_suffix": recipient, "expected": expected, **result})
    except HTTPError as failure:
        raise SystemExit(f"OpenRouter returned HTTP {failure.code}. Check access or rate limits.") from None
    except (URLError, TimeoutError):
        raise SystemExit("OpenRouter did not respond. Check the connection before retrying.") from None
    except (KeyError, IndexError, TypeError, ValueError):
        raise SystemExit("OpenRouter did not return a complete, valid review.") from None
    passed = all(check["decision"] == check["expected"] for check in checks)
    args.output.write_text(json.dumps({"mode": "read-only synthetic invoice review",
        "requested_model": model, "passed": passed, "reviews": checks}, indent=2) + "\n")
    if not passed:
        raise SystemExit(f"Review differed from the expected fixture outcome. Evidence saved to {args.output}.")
    print(f"Both OpenRouter reviews matched the fixtures. Evidence saved to {args.output}.")


if __name__ == "__main__":
    main()
