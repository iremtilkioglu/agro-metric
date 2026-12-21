"""Generate TypeScript types from the Agro Metric OpenAPI contract."""

import argparse
import json
from pathlib import Path
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "src/types/api.generated.ts"


def ts_type(schema):
    if "$ref" in schema:
        ref = schema["$ref"]

        if not ref.startswith("#/components/schemas/"):
            raise ValueError(f"Unsupported reference: {ref}")

        return ref.rsplit("/", 1)[-1]

    if "const" in schema:
        return json.dumps(schema["const"], ensure_ascii=False)

    if "enum" in schema:
        return " | ".join(
            json.dumps(value, ensure_ascii=False)
            for value in schema["enum"]
        )

    for keyword, separator in (
        ("anyOf", " | "),
        ("oneOf", " | "),
        ("allOf", " & "),
    ):
        if keyword in schema:
            return "(" + separator.join(
                ts_type(item) for item in schema[keyword]
            ) + ")"

    kind = schema.get("type")

    if kind == "array":
        return f"Array<{ts_type(schema['items'])}>"

    if kind == "object" or "properties" in schema:
        properties = schema.get("properties", {})
        required = set(schema.get("required", []))

        if not properties:
            additional = schema.get("additionalProperties", True)

            if additional is False:
                return "Record<string, never>"

            value = (
                ts_type(additional)
                if isinstance(additional, dict)
                else "unknown"
            )

            return f"Record<string, {value}>"

        fields = []

        for name, field in properties.items():
            optional = "" if name in required else "?"
            key = json.dumps(name)
            fields.append(
                f"{key}{optional}: {ts_type(field)};"
            )

        return "{ " + " ".join(fields) + " }"

    primitives = {
        "string": "string",
        "integer": "number",
        "number": "number",
        "boolean": "boolean",
        "null": "null",
    }

    if kind in primitives:
        return primitives[kind]

    if kind is None and set(schema) <= {
        "title", "description", "default", "examples"
    }:
        return "unknown"

    raise ValueError(f"Unsupported schema: {schema}")


def generate(contract):
    lines = [
        "// Generated from the Agro Metric OpenAPI contract.",
        "// Do not edit manually.",
        "",
    ]

    models = contract["components"]["schemas"]

    for name, schema in sorted(models.items()):
        if not name.isidentifier() or not name.isascii():
            raise ValueError(f"Unsupported model name: {name}")

        lines.append(
            f"export type {name} = {ts_type(schema)}"
        )
        lines.append("")

    endpoints = []

    for path, methods in sorted(contract["paths"].items()):
        if "get" not in methods:
            continue

        operation = methods["get"]

        response = (
            operation["responses"]["200"]
            ["content"]["application/json"]["schema"]
        )

        parameters = operation.get("parameters", [])

        if any(p["in"] != "query" for p in parameters):
            raise ValueError(f"Unsupported parameters: {path}")

        query_fields = []

        for param in parameters:
            optional = "" if param.get("required") else "?"
            name = json.dumps(param["name"])
            value = ts_type(param["schema"])

            query_fields.append(
                f"{name}{optional}: {value};"
            )

        query = (
            "{ " + " ".join(query_fields) + " }"
            if query_fields
            else "Record<string, never>"
        )

        endpoints.append(
            f"  {json.dumps(path)}: {{"
            f" query: {query};"
            f" response: {ts_type(response)};"
            " }"
        )

    lines.append("export interface ApiEndpoints {")
    lines.extend(endpoints)
    lines.append("}")
    lines.append("")

    return "\n".join(lines), len(models), len(endpoints)


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--url",
        default="http://127.0.0.1:8000/openapi.json",
    )

    parser.add_argument("--check", action="store_true")

    args = parser.parse_args()

    with urlopen(args.url, timeout=10) as response:
        contract = json.load(response)

    content, models, endpoints = generate(contract)

    if args.check:
        if not OUTPUT.exists() or OUTPUT.read_text() != content:
            raise SystemExit("[FAIL] API types are outdated.")

        print("[PASS] API types match the OpenAPI contract.")
        return

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(content, encoding="utf-8")

    print(f"[GENERATED] {OUTPUT.relative_to(ROOT)}")
    print(f"[PASS] Models: {models}")
    print(f"[PASS] GET endpoints: {endpoints}")


if __name__ == "__main__":
    main()
