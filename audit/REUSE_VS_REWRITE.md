# Architecture Recommendation: Reuse vs. Rewrite

**Date**: 2026-10-28  
**Recommendation**: **Clean Flutter Client Build + Structured FastAPI Backend Architecture** (Reference Existing Heuristics Only)

---

## 1. Summary Decision

We recommend **starting a clean Flutter project** for the mobile field-survey client and **building a production-ready FastAPI backend service**, while retaining the sample audio recordings for benchmarking and referencing the prompt concepts from `app.py`.

Attempting to "refactor" the existing codebase into a production system is not viable because:
1. **No Mobile Code Exists**: The repository contains zero Flutter or mobile files. A clean Flutter setup is required regardless.
2. **The Existing Code is a Single-File Demo Script**: `app.py` is a 210-line Streamlit web prototype. Streamlit is designed for internal data science dashboards, not as a RESTful backend for offline-first mobile apps.
3. **Severe Security & Architectural Liabilities**: The existing code has cleartext leaked API credentials, lacks multi-tenancy, lacks an asynchronous queue, and lacks authentication.

---

## 2. Component Evaluation

### 2.1 The Mobile Client (Flutter)
- **Status in Repo**: Completely absent.
- **Action**: **Clean Build (Greenfield)**.
- **Rationale**:
  - We will set up a modern Flutter application following **Feature-First Clean Architecture** (Presentation, Domain, Data layers per feature).
  - Integrates **Drift (SQLite)** for offline-first state persistence, **Riverpod** for testable reactive state management, **go_router** with role-based auth guards, **record** and **just_audio** for audio capture and timestamped clip playback, and **geolocator** with mock-location detection.

### 2.2 The Backend Service (FastAPI)
- **Status in Repo**: Absent (`app.py` runs Streamlit).
- **Action**: **Clean Build of FastAPI Backend Service**.
- **Rationale**:
  - A production field-survey engine requires asynchronous processing of audio uploads, hash verification, tenant-scoped storage, background AI pipelines, and human-in-the-loop review queues.
  - Streamlit cannot handle concurrent offline field sync, multipart resumable chunk uploads, or JWT authentication.
  - A clean FastAPI structure with Pydantic schemas, SQLAlchemy/SQLModel multi-tenant models, and background task workers (Celery/ARQ/FastAPI BackgroundTasks) ensures security, testability, and scalability.

### 2.3 What Can Be Reused or Referenced
1. **Audio Test Samples**:
   - `recorded.wav` (~8.0 MB), `response.wav` (~100.9 MB), and `survey.wav` (~2.5 MB).
   - **Action**: Retain in a dedicated `test_assets/audio/` directory. Use them as golden inputs for local Whisper transcription benchmarking, format conversion tests, and duration/chunking tests.
2. **Prompt Logic & Categorization Heuristics**:
   - The green/red split concept ([app.py:145-158](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L145-L158)) and keyword fallback list (`name`, `issue`, `problem`, `leader`, `society`, `government`, `public`) ([app.py:191](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L191)) reflect early domain requirements.
   - **Action**: Incorporate into the versioned backend prompt template and local deterministic fallback classifier.

---

## 3. Target Technology Stack & Justification

| Layer | Recommended Choice | Justification |
|---|---|---|
| **Mobile Framework** | **Flutter 3.47+ / Dart 3.13+** | Single cross-platform codebase for Android & iOS; high performance on low-end hardware; rich audio and location plugins. |
| **Mobile State & DI** | **Riverpod 2.x** | Compile-safe, testable without BuildContext, ideal for clean architecture. |
| **Mobile Local DB** | **Drift (SQLite) + SQLCipher** | Strongly typed, reactive SQLite ORM; supports offline-first sync state machine and client-side database encryption. |
| **Mobile Audio & GPS** | **record + just_audio + geolocator** | Production-grade audio recording (AAC/Opus), precise sub-clip playback by millisecond offset, and mock-location detection. |
| **Backend Framework** | **FastAPI + Uvicorn** | High performance async REST API, auto OpenAPI/Swagger documentation, native Pydantic validation. |
| **Database & ORM** | **PostgreSQL (or SQLite for local dev) + SQLAlchemy 2.0** | Robust relational data integrity with mandatory multi-tenant scoping (`tenant_id`). |
| **AI Speech & NLP** | **Whisper API / Faster-Whisper + GPT-4o-mini** | Segment-level timestamp preservation (`verbose_json`), multi-lingual Indic transcription, structured JSON classification with zero stance bias. |

