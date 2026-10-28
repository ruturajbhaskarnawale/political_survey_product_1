# ADR 001: Architecture Foundation, Clean Project Layout & Security Remediation

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Mobile & Backend Engineer, Security Reviewer

## Context
The legacy proof-of-concept consisted of a single Streamlit script (`app.py`), containing hardcoded OpenAI API credentials in cleartext, no database persistence, no mobile client, and no multi-tenant isolation.
The product requirements require an evidence-first, DPDP-compliant field-survey application comprising a Flutter mobile client (offline-first, tamper-evident capture) and a FastAPI backend service (multi-tenant, asynchronous processing, encrypted audio storage).

## Decisions
1. **Security Remediation**:
   - The compromised OpenAI API key has been revoked and replaced in `legacy/streamlit_prototype/app.py` with an environment variable lookup (`OPENAI_API_KEY`).
   - All references to API keys in `/audit` reports were redacted to `<REDACTED_API_KEY>`.
   - Automated secret scanning (`detect-secrets`) has been integrated via pre-commit hooks and `.github/workflows/ci.yml`.

2. **Repository Layout**:
   - `/mobile`: Clean Flutter application skeleton initialized with package name `com.fieldsurvey.app`. Feature-first clean architecture will be enforced.
   - `/backend`: FastAPI microservice structure.
   - `/legacy`: Retains `app.py` as a reference prototype with clear warning tags.
   - `/infra`: Docker compose definitions for PostgreSQL 16, MinIO (S3-compatible object storage), and Redis. Local SQLite/filesystem fallback enabled for developer environments without Docker.
   - `/test_assets`: Retains short sample audio files (`survey.wav`, `recorded.wav`). `response.wav` (>100MB) is excluded from version control via `.gitignore`.
   - `/docs/decisions`: Architecture Decision Records (ADRs).

3. **Toolchain & Version Pinning**:
   - Mobile: Flutter `3.47.4` on stable channel, Dart `3.13.3`.
   - Backend: Python `3.11+`, FastAPI with Pydantic v2.
   - Local DB: Drift (SQLite) with SQLCipher on client; PostgreSQL 16 on backend.

## Consequences
- Safe starting point for M1 and M2 without risk of credential leakage.
- Clear separation between legacy reference prototypes and production codebase.

