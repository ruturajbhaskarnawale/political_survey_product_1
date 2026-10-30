# ADR 002: Persistence Layer and ORM Selection (TypeORM)

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Backend Engineer, Database Architect

## Context
The Python backend uses SQLAlchemy 2.0 Async with PostgreSQL. We evaluated the two leading TypeScript ORMs for NestJS: **TypeORM** and **Prisma Client**.

### Criteria Matrix

| Evaluation Criterion | TypeORM | Prisma Client | Winner |
| :--- | :--- | :--- | :---: |
| **Native PostgreSQL ENUMs** | Native `@Column({ type: 'enum', enumName: 'user_role' })` matching existing PostgreSQL types | Requires Prisma enum declarations in `.prisma` | TypeORM |
| **PostgreSQL JSONB** | Direct `@Column({ type: 'jsonb' })` support with deep querying | Maps to Json type, limited raw JSONB operators | TypeORM |
| **Transactions & Scope** | Native `QueryRunner`, `DataSource.transaction()`, and AsyncLocalStorage context | Transaction client object passing required | TypeORM |
| **Multi-Tenant Isolation** | Supports TypeORM Subscriptions, custom Base Repository, and transaction-scoped context | Prisma extension required (`$extends`) | TypeORM |
| **Schema Ownership & Zero Sync** | Seamless `synchronize: false` preventing any schema mutation | Prisma requires keeping `schema.prisma` in sync manually | TypeORM |
| **Raw SQL Escape Hatch** | Built-in `dataSource.query()` with parameter binding | `$queryRaw` | Tie |

## Decision
Adopt **TypeORM 0.3.x (`@nestjs/typeorm`)** as the primary persistence layer.
- `synchronize: false` is permanently enforced.
- Entities are mapped 1:1 to the 15 existing PostgreSQL tables without modifying database schemas.
- Per-request tenant isolation is implemented using an `AsyncLocalStorage`-backed `TenantContextService` and a custom `TenantScopedRepository`.

## Consequences
- No database migrations or schema transformations are needed during migration.
- Existing foreign key constraints, indexes, and unique constraints remain untouched.

