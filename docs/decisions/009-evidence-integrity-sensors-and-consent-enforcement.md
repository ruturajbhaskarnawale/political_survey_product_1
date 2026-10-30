# ADR 009: Evidence Integrity, Sensor Diagnostics, and Code-Level Consent Enforcement

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Lead Flutter Architect, Principal Security Engineer

## Context
In Milestone M3 and Phase 2 requirements:
1. Consent must be enforced in code at the service level, not only in the UI navigation layer.
2. The recording pipeline must interface with real audio hardware, compute genuine SHA-256 hashes of saved audio bytes, stream amplitude for waveform feedback, and enforce a 10-minute duration cap.
3. GPS fixes must be captured with accuracy radii and timestamping, with automated detection and blocking of mock location spoofing.
4. Offline surveys must survive airplane mode and recover seamlessly through a background synchronization daemon.

## Decisions
1. **Consent-Gated Recorder Service (`RecordingService`)**:
   - `RecordingService.startRecording({required String surveyId})` queries `ConsentService` before initializing audio recording.
   - Throws `ConsentMandatoryException` if affirmative consent is absent or withdrawn, preventing microphone activation even if mis-routed.

2. **Real Audio Hashing & Evidence Bundling**:
   - Audio is saved to the sandboxed application directory (`getApplicationDocumentsDirectory()`).
   - On completion, `crypto.sha256` generates the exact hash directly from the saved audio file bytes, guaranteeing verifiable chain-of-custody.
   - Packages `GPSSample` points, device telemetry, and timestamped events into `EvidenceBundle`.

3. **Sensor Diagnostics & Mock Location Fraud Detection**:
   - `SensorService` aggregates microphone permissions, GPS fixes, battery levels, and storage.
   - Flags and blocks recording if `position.isMocked` is true, preventing surveyor spoofing.

4. **Background Offline Sync Daemon (`SyncDaemonService`)**:
   - Monitors `Connectivity().onConnectivityChanged`.
   - On connection restoration, uploads pending items with SHA-256 validation and manages retry backoff.
   - Implements `logoutGuard` preventing surveyors from logging out with unsynced field surveys.

## Verification
- `phase2_capture_and_evidence_test.dart`:
  - Verified consent refusal blocks recording.
  - Verified authentic SHA-256 matches physical file bytes.
  - Verified mock GPS detection triggers blocking status.
  - Verified offline-to-online queue recovery.
- `flutter test`: 16/16 tests passing.

