# Dependency Crosswalk: Python (FastAPI) to NestJS (TypeScript)

## 1. Runtime & Core Framework

| Python Package | Current Version | Node/NestJS Target Package | Target Version | Purpose / Architectural Equivalency |
| :--- | :--- | :--- | :--- | :--- |
| **Python** | 3.11.x / 3.12.x | **Node.js** | `v20.x LTS` (Active LTS) | JavaScript/TypeScript asynchronous server-side runtime |
| **FastAPI** | `>=0.111.0` | **@nestjs/core, @nestjs/common** | `^10.3.8` | Inversion-of-Control (IoC), DI container, HTTP pipeline, routing decorators |
| **uvicorn[standard]** | `>=0.30.0` | **@nestjs/platform-express** | `^10.3.8` | Underlying HTTP server engine (Express 4.x / Node HTTP) |
| **pydantic** | `>=2.7.0` | **class-validator**, **class-transformer** | `^0.14.1`, `^0.5.1` | DTO request/response schemas, type coercion, declarative validation |
| **pydantic-settings** | `>=2.2.0` | **@nestjs/config**, **joi** | `^3.2.2`, `^17.13.0` | Environment variable parsing, schema validation, type-safe settings |

---

## 2. Persistence & Database

| Python Package | Current Version | Node/NestJS Target Package | Target Version | Purpose / Architectural Equivalency |
| :--- | :--- | :--- | :--- | :--- |
| **sqlalchemy** | `>=2.0.30` | **typeorm**, **@nestjs/typeorm** | `^0.3.20`, `^10.0.2` | Relational Entity mapping, Unit-of-Work, QueryBuilder, Transactions |
| **asyncpg** | `>=0.29.0` | **pg**, **@types/pg** | `^8.11.5`, `^8.11.4` | Native PostgreSQL connection pool driver with binary protocol |
| **alembic** | `>=1.13.0` | **TypeORM Migration CLI** | `^0.3.20` | Versioned schema migration files (ownership retained by Alembic until cutover) |

---

## 3. Authentication & Cryptography

| Python Package | Current Version | Node/NestJS Target Package | Target Version | Purpose / Architectural Equivalency |
| :--- | :--- | :--- | :--- | :--- |
| **passlib[argon2]** | `>=1.7.4` | **argon2** (or **@node-rs/argon2**) | `^0.40.1` | Argon2id password hashing compatible with existing password hashes in DB |
| **argon2-cffi** | `>=23.1.0` | Built-in via native bindings in `argon2` | N/A | Underlying C-optimized Argon2 cryptographic primitives |
| **pyjwt** | `>=2.8.0` | **@nestjs/jwt**, **passport-jwt** | `^10.2.0`, `^4.0.1` | HS256 JWT access and refresh token signing, expiration, and payload extraction |

---

## 4. Audio, Multipart & File Storage

| Python Package | Current Version | Node/NestJS Target Package | Target Version | Purpose / Architectural Equivalency |
| :--- | :--- | :--- | :--- | :--- |
| **python-multipart** | `>=0.0.9` | **multer**, **@types/multer** | `^1.4.5-lts.1` | Multipart form-data parser for audio file uploads |
| **aiofiles** | `>=23.2.1` | **node:fs/promises** | Built-in Node 20 | Non-blocking file I/O operations for local audio chunk writing |
| *(built-in hashlib)* | stdlib | **node:crypto** | Built-in Node 20 | SHA-256 integrity hash verification over file streams and export manifests |

---

## 5. HTTP Clients & External AI Services

| Python Package | Current Version | Node/NestJS Target Package | Target Version | Purpose / Architectural Equivalency |
| :--- | :--- | :--- | :--- | :--- |
| **httpx** | `>=0.27.0` | **@nestjs/axios**, **axios** | `^3.0.2`, `^1.6.8` | HTTP client for outbound API communications |
| *(openai python)* | (via httpx) | **openai** | `^4.40.0` | Official OpenAI SDK for Whisper-1 speech recognition and GPT-4o-mini |

---

## 6. Testing Frameworks

| Python Package | Current Version | Node/NestJS Target Package | Target Version | Purpose / Architectural Equivalency |
| :--- | :--- | :--- | :--- | :--- |
| **pytest** | `>=8.2.0` | **jest**, **ts-jest** | `^29.7.0`, `^29.1.2` | Test runner, assertions, test isolation, coverage reporters |
| **pytest-asyncio** | `>=0.23.0` | Built-in async/await support in Jest | N/A | Asynchronous execution of database and API tests |
| *(httpx ASGI client)* | test fixture | **supertest**, **@types/supertest** | `^6.3.3` | Black-box HTTP end-to-end endpoint execution against running service |

