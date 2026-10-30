# ADR 001: Node.js LTS Runtime and NestJS Major Version Selection

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Backend Engineer, Migration Architect

## Context
Migrating the Python FastAPI backend to NestJS requires selecting and pinning the Node.js runtime and NestJS framework versions that provide long-term stability, modern TypeScript support, and broad ecosystem compatibility.

## Decision
1. **Node.js Runtime**: **Node.js 20 LTS (Active LTS)**
   - Pinned via `.nvmrc` and `package.json` engines (`>=20.12.0 <21.0.0`).
   - Rationale: Fully supported by AWS, Google Cloud, Docker Alpine images, and provides native `fetch`, Web Crypto, and high-performance `node:fs/promises`.
2. **NestJS Version**: **NestJS 10.x (`^10.3.8`)**
   - Major version 10 is mature, battle-tested, and fully compatible with TypeScript 5.4+ and TypeORM 0.3+.

## Consequences
- Guarantees enterprise LTS maintenance through April 2026+.
- Developers and CI pipelines will execute on identical Node 20 runtime semantics.

