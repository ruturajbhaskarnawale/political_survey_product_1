import os
import sys
import ast
import csv
import json

backend_dir = os.path.abspath("backend")
sys.path.insert(0, backend_dir)

rows = []

# 1. Routes from openapi.python.json
with open("migration/contract/openapi.python.json", "r", encoding="utf-8") as f:
    openapi = json.load(f)

for path, methods in openapi.get("paths", {}).items():
    for method, op in methods.items():
        summary = op.get("summary", "")
        op_id = op.get("operation_id", "")
        tags = op.get("tags", ["General"])
        tag = tags[0] if tags else "General"
        
        # Determine target controller
        module_name = tag.lower().replace(" ", "_")
        target_ctrl = f"src/modules/{module_name}/{module_name}.controller.ts"
        
        rows.append({
            "Category": "Route",
            "Source_File": f"backend/app/api/{module_name}.py" if os.path.exists(f"backend/app/api/{module_name}.py") else "backend/app/main.py",
            "Source_Symbol_Or_Key": f"{method.upper()} {path}",
            "Lines": "Endpoint Definition",
            "Description_And_Purpose": summary or op_id,
            "Target_Nest_Location": target_ctrl,
            "Status": "Mapped"
        })

# 2. Python Classes, Functions, and Enums from backend/app
for root, dirs, files in os.walk(backend_dir):
    dirs[:] = [d for d in dirs if d not in ('__pycache__', '.pytest_cache', 'storage_data')]
    for file in files:
        if not file.endswith(".py"):
            continue
        filepath = os.path.join(root, file)
        relpath = os.path.relpath(filepath, ".").replace("\\", "/")
        
        with open(filepath, "r", encoding="utf-8", errors="ignore") as fp:
            src = fp.read()
        
        try:
            tree = ast.parse(src, filename=filepath)
        except Exception:
            continue
            
        for node in tree.body:
            if isinstance(node, ast.ClassDef):
                category = "Class/Model"
                if any(b.id == "Base" for b in node.bases if isinstance(b, ast.Name)):
                    category = "ORM Entity"
                    target = f"src/database/entities/{node.name.lower()}.entity.ts"
                elif any("Enum" in getattr(b, "id", "") or "Enum" in getattr(b, "attr", "") for b in node.bases):
                    category = "Enum"
                    target = f"src/common/enums/{node.name.lower()}.enum.ts"
                elif any("BaseModel" in getattr(b, "id", "") for b in node.bases):
                    category = "DTO"
                    target = f"src/modules/{file.replace('.py','')}/dto/{node.name.lower()}.dto.ts"
                elif any("BaseSettings" in getattr(b, "id", "") for b in node.bases):
                    category = "Config"
                    target = "src/config/configuration.ts"
                else:
                    target = f"src/modules/{file.replace('.py','')}/{node.name.lower()}.service.ts"
                
                rows.append({
                    "Category": category,
                    "Source_File": relpath,
                    "Source_Symbol_Or_Key": node.name,
                    "Lines": f"{node.lineno}-{getattr(node, 'end_lineno', node.lineno)}",
                    "Description_And_Purpose": ast.get_docstring(node) or f"Class {node.name}",
                    "Target_Nest_Location": target,
                    "Status": "Mapped"
                })
                
            elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                # Avoid capturing router decorators as standalone if in api
                if "app/api" in relpath:
                    continue # Already captured in routes
                rows.append({
                    "Category": "Function/Service",
                    "Source_File": relpath,
                    "Source_Symbol_Or_Key": node.name,
                    "Lines": f"{node.lineno}-{getattr(node, 'end_lineno', node.lineno)}",
                    "Description_And_Purpose": ast.get_docstring(node) or f"Function {node.name}",
                    "Target_Nest_Location": f"src/modules/{os.path.basename(os.path.dirname(relpath))}/{file.replace('.py','')}.service.ts",
                    "Status": "Mapped"
                })

# 3. Environment Variables from app/core/config.py
from app.core.config import Settings
for field_name, field_info in Settings.model_fields.items():
    rows.append({
        "Category": "Config/Env",
        "Source_File": "backend/app/core/config.py",
        "Source_Symbol_Or_Key": field_name,
        "Lines": "Field Definition",
        "Description_And_Purpose": f"Type: {field_info.annotation}, Default: {field_info.default}",
        "Target_Nest_Location": "src/config/configuration.ts",
        "Status": "Mapped"
    })

# 4. Dependencies from requirements.txt
with open("backend/requirements.txt", "r", encoding="utf-8") as f:
    reqs = [line.strip() for line in f if line.strip() and not line.startswith("#")]

dep_map = {
    "fastapi": "@nestjs/core, @nestjs/common, @nestjs/platform-express",
    "uvicorn[standard]": "Built-in Node.js HTTP server / NestJS runtime",
    "pydantic": "class-validator, class-transformer",
    "pydantic-settings": "@nestjs/config",
    "sqlalchemy": "typeorm, @nestjs/typeorm",
    "asyncpg": "pg (node-postgres)",
    "alembic": "typeorm migration CLI",
    "pyjwt": "@nestjs/jwt, passport-jwt",
    "passlib[argon2]": "argon2 (npm)",
    "argon2-cffi": "argon2 (npm)",
    "python-multipart": "multer, @types/multer",
    "aiofiles": "fs/promises (node:fs/promises)",
    "httpx": "@nestjs/axios, axios",
    "pytest": "jest, ts-jest, @types/jest",
    "pytest-asyncio": "jest (native async support)"
}

for req in reqs:
    pkg = req.split(">=")[0].split("==")[0].strip()
    target_dep = dep_map.get(pkg, "decision needed")
    rows.append({
        "Category": "Dependency",
        "Source_File": "backend/requirements.txt",
        "Source_Symbol_Or_Key": req,
        "Lines": "Dependency Line",
        "Description_And_Purpose": f"Python dependency {pkg}",
        "Target_Nest_Location": f"package.json dependencies: {target_dep}",
        "Status": "Mapped" if target_dep != "decision needed" else "Decision Needed"
    })

# 5. Migrations
for m in os.listdir("backend/alembic/versions"):
    if m.endswith(".py"):
        rows.append({
            "Category": "Migration",
            "Source_File": f"backend/alembic/versions/{m}",
            "Source_Symbol_Or_Key": m,
            "Lines": "Full file",
            "Description_And_Purpose": "Initial database schema migration (15 tables)",
            "Target_Nest_Location": f"src/database/migrations/{m.replace('.py', '.ts')}",
            "Status": "Mapped"
        })

# 6. Tests from backend/tests
for t in os.listdir("backend/tests"):
    if t.startswith("test_") and t.endswith(".py"):
        rows.append({
            "Category": "Test",
            "Source_File": f"backend/tests/{t}",
            "Source_Symbol_Or_Key": t,
            "Lines": "Full test suite",
            "Description_And_Purpose": f"Automated test suite {t}",
            "Target_Nest_Location": f"test/{t.replace('test_', '').replace('.py', '.e2e-spec.ts')}",
            "Status": "Mapped"
        })

# Write INVENTORY.csv
out_csv = "migration/INVENTORY.csv"
fieldnames = ["Category", "Source_File", "Source_Symbol_Or_Key", "Lines", "Description_And_Purpose", "Target_Nest_Location", "Status"]

with open(out_csv, "w", encoding="utf-8", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=fieldnames)
    writer.writeheader()
    for r in rows:
        writer.writerow(r)

print(f"Generated {out_csv} with {len(rows)} mapped items.")
