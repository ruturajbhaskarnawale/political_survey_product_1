import sys
import os
import json

sys.path.insert(0, os.path.abspath("backend"))

from app.main import app

schema = app.openapi()
out_path = os.path.abspath("migration/contract/openapi.python.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(schema, f, indent=2)

print(f"Successfully exported OpenAPI schema to {out_path}")
print(f"Total paths defined: {len(schema.get('paths', {}))}")
for path, methods in schema.get('paths', {}).items():
    print(f"  {list(methods.keys())[0].upper():6} {path}")

