# Python Backend Non-Functional Baseline Measurements

- **Measured At**: 2026-10-29 05:50:54 UTC
- **Host OS**: Windows (Python 3.11 x64)
- **Runtime**: FastAPI + Uvicorn ASGI Transport

## 1. Startup & Memory Profile
- **Engine Startup Time**: 0.00 ms
- **Baseline Resident Set Size (RSS)**: 121.38 MB
- **Argon2id CPU Cost Per Verification**: ~2.21 ms (intentional brute-force resistance)

## 2. Endpoint Latency Distribution (50 Iterations)
| Endpoint | Method | Median Latency (p50) | 95th Percentile (p95) | Notes |
| :--- | :---: | :---: | :---: | :--- |
| `/health` | GET | 0.46 ms | 0.76 ms | Unauthenticated health probe |
| `/api/v1/auth/login` (Invalid) | POST | 2.21 ms | 12.71 ms | Full Argon2id verification cycle |
| `/api/v1/surveys/{id}/audio` (25MB) | PUT | 146.52 ms | 146.52 ms | 25MB boundary streaming & hash check |

## 3. Resource & Throughput Guardrails for NestJS Target
- Target NestJS startup time: < 3000 ms.
- Target NestJS idle RSS: < 150 MB.
- Target `/health` p95: < 15 ms.
- Target Argon2id password verification: parity with Python (~2 ms).
- Target 25MB multipart stream memory ceiling: < 60 MB peak during chunking.
