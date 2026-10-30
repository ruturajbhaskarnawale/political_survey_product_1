# ADR 003: HTTP Adapter and Streaming Audio Upload Architecture

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Backend Engineer, Security Reviewer

## Context
Survey interviews involve audio files up to 25 MB and 10 minutes in duration. The HTTP layer must handle chunked uploads, real-time SHA-256 integrity verification, and audio format magic-byte validation without unbounded memory consumption.

## Decision
1. **HTTP Adapter**: **`@nestjs/platform-express`**
   - Rationale: Maximum stability, native ecosystem integration with `multer` for streaming multipart uploads, and wide middleware support.
2. **Streaming & Hash Verification**:
   - Audio uploads are processed through a custom `AudioUploadPipe` utilizing `multer.diskStorage` targeting tenant-scoped directories (`/storage_data/{tenant_id}/{survey_id}/`).
   - Magic bytes are checked from the first 16 bytes of the stream before writing continues:
     - RIFF/WAV: `52 49 46 46 ... 57 41 56 45`
     - MP3: `49 44 33` or `FF FB`
     - AAC: `FF F1` or `FF F9`
     - OGG: `4F 67 67 53`
   - A `crypto.createHash('sha256')` stream runs concurrently with the file write to compute the SHA-256 digest in real-time, matching it against the client's `X-Content-SHA256` header and evidence bundle.

## Consequences
- Constant, bounded memory overhead (< 50MB per upload worker).
- Fail-closed security: invalid magic bytes or checksum mismatches abort immediately and clean up unverified bytes on disk.

