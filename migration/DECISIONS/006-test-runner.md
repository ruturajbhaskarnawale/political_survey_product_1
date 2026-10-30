# ADR 006: Test Runner and Characterisation Suite Architecture

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Backend Engineer, QA Architect

## Context
Phase 1 requires a language-neutral, black-box characterisation test suite driven by a `BASE_URL` environment variable that must execute green against both the Python FastAPI service and later the NestJS service without modification.

## Decision
1. **Runner**: **Jest + Axios / Supertest** (or a standalone TypeScript/Node HTTP test runner).
   - Driven entirely by `BASE_URL` (e.g. `http://localhost:8000` for Python, `http://localhost:3000` for NestJS).
   - Interacts purely over the wire (HTTP requests, real JWT headers, multipart file uploads).
   - Does not import Python ORM or NestJS internal code, ensuring 100% black-box behavioral verification.
2. **Deterministic Synthetic Test Data**:
   - Uses synthetic tenant accounts (`tenant-alpha`, `tenant-beta`) and synthetic mock survey payloads.
   - Strictly forbids real voter audio or personal information.

## Consequences
- Single test suite proves cross-stack API parity.
- Serves as the automated Gate 1 and Gate 2 verification gate.

