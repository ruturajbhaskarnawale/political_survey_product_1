import sys
import os
import json
from sqlalchemy.schema import CreateTable, CreateIndex
from sqlalchemy.dialects import postgresql

sys.path.insert(0, os.path.abspath("backend"))

from app.core.database import Base
import app.models.entities as entities

dialect = postgresql.dialect()

tables_info = {}
ddl_statements = []

# Enums
ddl_statements.append("-- Custom PostgreSQL ENUM Types")
ddl_statements.append("CREATE TYPE user_role AS ENUM ('SURVEYOR', 'SUPERVISOR', 'ANALYST', 'ADMIN');")
ddl_statements.append("CREATE TYPE survey_state AS ENUM ('DRAFT', 'RECORDED', 'QUEUED', 'UPLOADING', 'UPLOADED', 'PROCESSING', 'PROCESSED', 'FAILED_RETRYABLE', 'FAILED_NEEDS_ATTENTION', 'WITHDRAWN', 'PURGED');\n")

for table in Base.metadata.sorted_tables:
    create_table_stmt = str(CreateTable(table).compile(dialect=dialect)).strip()
    ddl_statements.append(f"-- Table: {table.name}")
    ddl_statements.append(f"{create_table_stmt};\n")
    
    col_data = []
    for col in table.columns:
        col_data.append({
            "name": col.name,
            "type": str(col.type.compile(dialect=dialect)),
            "nullable": col.nullable,
            "primary_key": col.primary_key,
            "default": str(col.default.arg) if col.default is not None else None,
            "foreign_keys": [str(fk.target_fullname) for fk in col.foreign_keys]
        })
        
    indexes = []
    for idx in table.indexes:
        create_idx_stmt = str(CreateIndex(idx).compile(dialect=dialect)).strip()
        ddl_statements.append(f"{create_idx_stmt};\n")
        indexes.append({
            "name": idx.name,
            "columns": [c.name for c in idx.columns],
            "unique": idx.unique
        })
        
    unique_constraints = []
    for uc in table.constraints:
        if uc.__class__.__name__ == "UniqueConstraint":
            unique_constraints.append({
                "name": uc.name,
                "columns": [c.name for c in uc.columns]
            })
            
    tables_info[table.name] = {
        "columns": col_data,
        "indexes": indexes,
        "unique_constraints": unique_constraints
    }

# Write schema.sql
with open("migration/db/schema.sql", "w", encoding="utf-8") as f:
    f.write("\n".join(ddl_statements))

# Write schema_metadata.json
with open("migration/db/schema_metadata.json", "w", encoding="utf-8") as f:
    json.dump(tables_info, f, indent=2)

# Write alembic_state.json
alembic_info = {
    "current_head": "f5023a8bf582",
    "revisions": [
        {
            "revision_id": "f5023a8bf582",
            "down_revision": None,
            "description": "001_initial_schema",
            "file": "backend/alembic/versions/f5023a8bf582_001_initial_schema.py",
            "tables_created": list(tables_info.keys())
        }
    ]
}

with open("migration/db/alembic_state.json", "w", encoding="utf-8") as f:
    json.dump(alembic_info, f, indent=2)

print(f"Generated schema.sql, schema_metadata.json, alembic_state.json across {len(tables_info)} tables.")

