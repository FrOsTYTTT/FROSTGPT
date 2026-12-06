"""Safe structured-UI response helpers for FrOsTAI Server AI.

This module validates model-produced UI payloads before an API sends them to
the client. It does not render HTML, execute JavaScript, or change the server
route by itself; import these helpers from the existing chat handler.
"""

from __future__ import annotations

import json
from typing import Any

MAX_COMPONENTS = 12
MAX_COLUMNS = 12
MAX_ROWS = 100
MAX_TEXT = 8_000
SUPPORTED_TYPES = {"table", "explanation", "list", "card"}


def _clean_text(value: Any, *, limit: int = MAX_TEXT) -> str:
    """Convert a value to bounded plain text; never interpret it as markup."""
    if value is None:
        return ""
    if isinstance(value, (dict, list)):
        value = json.dumps(value, ensure_ascii=False)
    return str(value).strip()[:limit]


def _parse_payload(value: Any) -> Any:
    if isinstance(value, str):
        try:
            return json.loads(value)
        except (json.JSONDecodeError, TypeError):
            return None
    return value


def validate_ui_response(value: Any) -> dict[str, Any] | None:
    """Return a normalized UI payload, or None when the payload is invalid.

    Accepted top-level shape:
      {"type": "ui", "components": [{"type": "table", ...}]}

    Supported components: table, explanation, list, card.
    Unknown keys and unsupported component types are ignored/rejected safely.
    """
    payload = _parse_payload(value)
    if not isinstance(payload, dict) or payload.get("type") != "ui":
        return None

    raw_components = payload.get("components")
    if not isinstance(raw_components, list):
        return None

    components: list[dict[str, Any]] = []
    for item in raw_components[:MAX_COMPONENTS]:
        if not isinstance(item, dict):
            continue

        kind = item.get("type")
        if kind not in SUPPORTED_TYPES:
            continue

        component: dict[str, Any] = {"type": kind}
        title = _clean_text(item.get("title"), limit=200)
        if title:
            component["title"] = title

        if kind == "table":
            columns = item.get("columns")
            rows = item.get("rows")
            if not isinstance(columns, list) or not isinstance(rows, list):
                continue
            safe_columns = [_clean_text(col, limit=120) for col in columns[:MAX_COLUMNS]]
            if not safe_columns:
                continue
            safe_rows = []
            for row in rows[:MAX_ROWS]:
                if not isinstance(row, (list, tuple)):
                    continue
                safe_rows.append([
                    _clean_text(cell, limit=1_000)
                    for cell in list(row)[:len(safe_columns)]
                ])
            component.update({"columns": safe_columns, "rows": safe_rows})

        elif kind == "explanation":
            content = _clean_text(item.get("content"))
            if not content:
                continue
            component["content"] = content

        elif kind == "list":
            items = item.get("items")
            if not isinstance(items, list):
                continue
            safe_items = [_clean_text(entry, limit=1_000) for entry in items[:MAX_ROWS]]
            safe_items = [entry for entry in safe_items if entry]
            if not safe_items:
                continue
            component["items"] = safe_items
            component["ordered"] = bool(item.get("ordered", False))

        elif kind == "card":
            description = _clean_text(item.get("description"))
            if not title and not description:
                continue
            if description:
                component["description"] = description

        components.append(component)

    if not components:
        return None
    return {"type": "ui", "components": components}


def ui_response_or_text(value: Any, fallback_text: str = "") -> dict[str, Any]:
    """Return a validated UI response or a plain-text response fallback."""
    normalized = validate_ui_response(value)
    if normalized is not None:
        return normalized
    return {"type": "text", "reply": _clean_text(fallback_text)}


def parse_model_response(raw_response: str) -> dict[str, Any]:
    """Parse a model response.

    If it contains valid UI JSON, return it as UI. Otherwise preserve the
    original response as plain text for the existing chat UI.
    """
    raw = _clean_text(raw_response)
    normalized = validate_ui_response(raw)
    if normalized is not None:
        return normalized
    return {"type": "text", "reply": raw}


if __name__ == "__main__":
    # Quick local smoke test: python ai/ui_response.py
    sample = {
        "type": "ui",
        "components": [
            {
                "type": "table",
                "title": "Example results",
                "columns": ["Name", "Score"],
                "rows": [["Alex", 95], ["Jordan", 88]],
            },
            {
                "type": "explanation",
                "title": "What this means",
                "content": "The first result has the higher score.",
            },
        ],
    }
    result = validate_ui_response(sample)
    assert result is not None and len(result["components"]) == 2
    assert validate_ui_response({"type": "ui", "components": [{"type": "html", "content": "<script>"}]}) is None
    assert parse_model_response("Hello!") == {"type": "text", "reply": "Hello!"}
    print("ui_response.py: all smoke tests passed")
