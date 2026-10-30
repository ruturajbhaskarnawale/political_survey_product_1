# ADR 008: PostgreSQL Database Migration, Native JSONB, and Async Alembic Versioning

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Backend Engineer, Database Architect

## Context
Milestones M1–M6 operated on an async SQLite file for fast prototyping. To transition to a production-grade multi-tenant backend capable of handling high-concurrency mobile field uploads, concurrent transcription processing, and high-performance JSON queries, the backend required migration from SQLite to PostgreSQL.

## Decisions

1. **Async PostgreSQL Driver (`asyncpg`)**:
   - Replaced default SQLite connection with PostgreSQL async driver:
     `postgresql+asyncpg://survey_admin:dev_secret_pw_change_me@localhost:5432/field_survey_db`
   - Added connection pool parameters (`pool_size=10`, `max_overflow=20`, `pool_pre_ping=True`, `pool_recycle=3600`) to guarantee robust connection recycling and avoid zombie sockets.

2. **Native JSONB with SQLite Fallback (`UniversalJSON`)**:
   - Implemented `JSON().with_variant(postgresql.JSONB, "postgresql")` across all 6 JSON columns (`survey_template`, `custom_taxonomy`, `demographics`, `gps_samples`, `segments`, `reasons`).
   - Enables binary indexed querying (GIN indexing) on PostgreSQL while preserving lightweight SQLite compatibility during fast unit test execution.

3. **Explicit Named PostgreSQL ENUMs**:
   - Configured `Enum(UserRole, name="user_role")` and `Enum(SurveyState, name="survey_state")` to ensure explicit PostgreSQL custom types (`CREATE TYPE ... AS ENUM`) rather than generic check constraints.

4. **Async Schema Versioning with Alembic**:
   - Initialized Alembic async environment (`backend/alembic`).
   - Configured `alembic/env.py` to bind dynamically to `settings.DATABASE_URL` and `Base.metadata`.
   - Generated baseline migration `001_initial_schema.py` capturing all 15 relational tables, tenant indexes, and unique constraints.

5. **Automated SQLite to PostgreSQL Migration Script**:
   - Created `backend/scripts/migrate_sqlite_to_pg.py` which extracts SQLite records and loads them into PostgreSQL respecting strict foreign-key dependency ordering (`tenants` -> `users` -> `campaigns` -> `surveys` -> child tables).

## Verification
- Baseline Alembic migration executed cleanly (`alembic upgrade head`).
- All 24 unit and integration tests executed and passed (`24 passed in 14.13s`).
- Migration pipeline verified with dry-run ETL and row-level conflict resolution (`ON CONFLICT DO NOTHING`).

