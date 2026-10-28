# Audit Report: AI Political Field-Survey App Engine

**Date**: 2026-10-28  
**Auditor**: Senior Mobile & Backend Engineer, Security Reviewer & Product Architect  
**Codebase**: `AI_Political_Survey_Demo.zip` / `AI_Political_Survey_Demo`  

---

## 1. Executive Summary

An audit of the provided repository reveals that the current project is a **minimal, single-file Streamlit prototype** (`app.py`), accompanied by three test `.wav` audio files and a mock `data.json` file. 

### Key High-Level Findings:
1. **Critical Security Vulnerability**: A live OpenAI API secret key (`sk-proj-...`) is **hardcoded directly in cleartext** on line 10 of `app.py`.
2. **Missing Flutter Mobile Client**: There is **no mobile application** present in the workspace. No Flutter code, Gradle build files, Xcode configurations, or mobile package manifests (`pubspec.yaml`) exist.
3. **No Production Backend**: There is **no FastAPI backend**, no persistent database (PostgreSQL/SQLite), no authentication service, no tenancy isolation, and no asynchronous task worker.
4. **Disjointed AI Implementation**: The current prototype demonstrates a rudimentary synchronous Streamlit UI calling OpenAI for transcription (`gpt-4o-mini-transcribe`) and basic green/red text classification (`gpt-4o-mini`). It does **not** link extracted issues to audio timestamps, does **not** capture consent, does **not** collect GPS or telemetry, and does **not** calculate fraud risk.
5. **Damaged Environment**: The local `venv` directory was built against an external machine path (`C:\Users\RUTUJA\AppData\Local\Programs\Python\Python312\python.exe`) and cannot execute directly on the current host without re-creation.

---

## 2. Inventory and Stack Detection

### 2.1 Workspace Structure
```
c:\Users\rutur\Downloads\AI_Political_Survey_Demo.zip\AI_Political_Survey_Demo\
├── app.py          (6,605 bytes, 210 lines - Streamlit prototype UI & OpenAI calls)
├── data.json       (242 bytes, 1 line - Static campaign array mock)
├── recorded.wav    (8,375,084 bytes ~ 8.0 MB - Audio sample)
├── response.wav    (105,840,058 bytes ~ 100.9 MB - Audio sample)
├── survey.wav      (2,646,044 bytes ~ 2.5 MB - Audio sample)
└── venv/           (Python virtual environment folder created for Python 3.12.4 by external user 'RUTUJA')
```

### 2.2 Component Map and Maturity Assessment

| Component | Detected Technology | Maturity Level | Evidence & Notes |
|---|---|---|---|
| **Mobile Client** | None | **Empty** | Zero mobile manifests (`pubspec.yaml`), no Dart files, no Android/iOS directories. |
| **Backend API** | None (FastAPI expected) | **Empty** | No REST/FastAPI endpoints exist. The only backend logic is embedded inside the Streamlit script. |
| **Web Prototype UI** | Streamlit 1.58.0 | **Prototype** | [app.py](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L1-L210); simple mock pages (`login`, `home`, `campaign`, `survey`, `admin`). |
| **Database & Persistence** | JSON file (`data.json`) | **Prototype / Incomplete** | [data.json](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/data.json#L1); contains 3 records; not read or modified dynamically by `app.py`. |
| **AI Transcription** | OpenAI API (`gpt-4o-mini-transcribe`) | **Prototype** | [app.py:119-122](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L119-L122); synchronous call on audio buffer; no timestamps captured. |
| **AI Classification** | OpenAI API (`gpt-4o-mini`) + Regex Fallback | **Prototype** | [app.py:140-196](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L140-L196); rudimentary sentence-level green/red separation. |
| **Security & Tenancy** | None | **Empty** | No authentication checks (dummy email/pw check in [app.py:43-46](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L43-L46)), hardcoded API key, no multi-tenant isolation. |
| **Consent & Rights** | None | **Empty** | No consent notice, no recording agreement, no DPDP compliance mechanism. |
| **Evidence & Telemetry** | None | **Empty** | No GPS capture, no audio hash, no device attestation, no audit logging. |

### 2.3 Git Repository & History Status
- The workspace directory `AI_Political_Survey_Demo` is **not a standalone Git repository** (no `.git` directory in root).
- The parent user profile contains a Git root at `C:/Users/rutur` with active branch `AIEngines` and historical commits related to reconciliation tools; however, the `AI_Political_Survey_Demo` folder was unzipped from an archive (`AI_Political_Survey_Demo.zip`) on 28-10-2026.
- The `venv/pyvenv.cfg` indicates the original environment was generated under `C:\Users\RUTUJA\OneDrive\Apps\AI_Political_Survey_Demo\venv`.

---

## 3. Build and Run Health Check

### 3.1 Mobile Toolchain
- `flutter --version`: **Flutter 3.47.4 • channel stable • Dart 3.13.3** installed on host.
- `flutter doctor`:
  - `[√] Flutter 3.47.4`
  - `[√] Windows Version 11+`
  - `[!] Android toolchain` (SDK 36.0.0 installed, but `cmdline-tools` missing and licenses need acceptance).
  - `[√] Chrome (Web) available`.
  - `[√] Visual Studio Build Tools 2019 available`.
- **Verdict**: Host can compile Flutter for Web/Windows out of the box; Android requires configuring Android SDK `cmdline-tools` before running local emulators/devices.

### 3.2 Python Environment
- Python version on host: `Python 3.11.9` / `Python 3.14.3` (at `C:\Program Files\Python311\python.exe`).
- Local `.\venv` invocation: **Fails** (`No Python at '"C:\Users\RUTUJA\AppData\Local\Programs\Python\Python312\python.exe'`).
- `app.py` syntax verification: Ran `python -m py_compile app.py` with exit code **0** (syntactically valid Python code).

---

## 4. Architectural & Codebase Audit

### 4.1 Client Architecture & Gaps
- **Architecture**: No mobile architecture present.
- **State Management**: Streamlit session state dictionary (`st.session_state.page`, `st.session_state.transcript`).
- **Navigation**: Imperative state switching without route protection or URL reflection.
- **Offline / Sync**: Zero offline queuing, local SQLite caching, or synchronization logic.

### 4.2 Backend & Pipeline Tracing
1. **Upload & Ingestion**: In [app.py:107-116](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L107-L116), audio is captured in browser memory via `st.audio_input` and dumped to a local temporary file (`tempfile.NamedTemporaryFile`).
2. **Transcription**: Directly sent to `client.audio.transcriptions.create(file=f, model="gpt-4o-mini-transcribe")`. Note: In the OpenAI public API, standard Whisper transcription is typically `whisper-1`. Timestamps (`response_format="verbose_json"`, `timestamp_granularities=["segment"]`) are **not requested**, resulting in a plain text blob.
3. **Classification**: Sent synchronously to `gpt-4o-mini` with a prompt asking for `[{"sentence": "...", "label": "green"|"red"}]`.
4. **Fallback Handling**: If JSON parsing fails, regex splits on `[.!?]` and performs keyword matching for `["name", "issue", "problem", "leader", "society", "government", "public"]`.
5. **Persistence**: The "Save" button ([app.py:198-199](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/app.py#L198-L199)) merely displays `st.success("Saved Successfully")` without writing to disk or database.

---

## 5. What to Keep vs. What to Discard

| Asset | Current State | Recommendation | Rationale |
|---|---|---|---|
| `app.py` | Monolithic Streamlit script | **Discard / Reference only** | Cannot serve as a production backend API or mobile client. It provides useful intent for prompt wording and fallback heuristics, but lacks async queuing, auth, multi-tenancy, and data schemas. |
| Hardcoded OpenAI Key | Cleartext in `app.py` | **Immediate Invalidation & Removal** | Active secret leakage risk. Must be revoked and moved to secure server-side environment variables. |
| Test Audio Files (`.wav`) | 3 sample audio recordings | **Keep in `test_assets/`** | Valuable for baseline benchmarking of transcription WER, format conversion, and testing the audio pipeline. |
| `data.json` | 3 mock campaign records | **Discard** | Unstructured mock JSON. Will be replaced by proper SQL relational schemas. |
| `venv/` | Broken external virtualenv | **Discard / Rebuild** | Points to external path; takes up unnecessary space and cannot execute cleanly. |

---

## 6. Audit Conclusion & Path Forward
The existing codebase is an early proof-of-concept prototype. To meet the product requirements of an enterprise, evidence-linked field survey platform adhering to India's DPDP Act 2023 / Rules 2025, the team must:
1. Establish a **clean, production-grade Flutter mobile application** adhering to feature-first clean architecture, offline SQLite storage, and tamper-evident telemetry.
2. Build a **FastAPI backend** with multi-tenant isolation, asynchronous worker pipelines, secure audio object storage, and auditable evidence linking.

