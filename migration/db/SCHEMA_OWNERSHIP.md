# Schema Ownership Policy and Evolution Strategy

## 1. Single Source of Truth
Until the Phase 3 final cutover, **Alembic in the Python backend remains the sole authority** for all database schema definitions, migrations, and DDL execution.
- No schema alterations may originate from NestJS or TypeORM during Phases 1 and 2.
- Any required relational schema change must be authored as an Alembic migration in `backend/alembic/versions/`, reviewed, tested, and applied first.

## 2. NestJS Schema Synchronization Rule
- The NestJS persistence layer (TypeORM) **MUST have `synchronize: false`** strictly enforced across all environments (development, test, staging, production).
- Automatic DDL generation or table mutation by the TypeScript runtime is strictly forbidden.

## 3. Schema Parity Verification (Zero-Diff Gate)
- During Phase 2, a automated schema-diff test compares the metadata generated from TypeORM entity models against the baseline `migration/db/schema_metadata.json`.
- The test asserts:
  - Exact match of table names (15 tables).
  - Exact match of column names, data types, nullability, and default expressions.
  - Exact match of PostgreSQL native ENUM types (`user_role`, `survey_state`).
  - Exact match of indexes, unique constraints, and foreign key cascades.
  - Zero unmapped columns or rogue relations.

## 4. Cutover Handover Protocol (Phase 3)
- Upon Phase 3 completion and signed-off canary soak:
  1. Alembic version state table (`alembic_version`) will be preserved in PostgreSQL.
  2. A baseline TypeORM migration reflecting Alembic head `f5023a8bf582` will be initialized.
  3. Migration ownership will officially transfer to TypeORM Migrations CLI.

