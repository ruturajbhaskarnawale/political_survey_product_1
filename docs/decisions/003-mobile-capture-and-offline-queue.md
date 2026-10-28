# ADR 003: Mobile Capture & Offline Queue State Machine Architecture

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Mobile & Backend Engineer, Security Reviewer

## Context
Milestone M2 requires building the client-side capture engine and offline state persistence for field surveyors operating in low-connectivity rural and urban areas in India, adhering strictly to:
1. **F2 (Consent-First Recording)**: Hardware recording must remain disabled until a valid multilingual consent record is committed.
2. **F5 (Idempotent Offline Queue)**: Surveys must queue locally with visible state transitions (`RECORDED` -> `QUEUED` -> `UPLOADING` -> `UPLOADED` -> `PROCESSING` -> `PROCESSED`) and survive app kill/device reboot without duplicate submissions.
3. **F6 (Evidence Bundle)**: Captures audio SHA-256 hash, GPS coordinates, accuracy radius, mock-location flags, and device telemetry.

## Decisions
1. **Flavors & Architecture**:
   - Implemented `FlavorConfig` supporting `dev`, `staging`, and `prod` with dedicated API base URLs and environment guards.
   - Clean architecture separating Presentation (widgets/screens), State/Domain (Riverpod notifiers and queue models), and Data layers (secure storage and database interfaces).

2. **Multilingual Consent (DPDP Act 2023 / Rules 2025)**:
   - Built itemized plain-language notices in **English (`en`)**, **Hindi (`hi`)**, and **Marathi (`mr`)** (`features/consent/consent_notices.dart`).
   - Notice explicitly lists purpose, collected data, 30-day audio retention policy, right to withdraw, and designated DPO contact (`dpo@fieldsurvey.internal`).
   - Affirmative physical tap required; negative path returns surveyor to home without enabling recording.

3. **Pre-Recording Checklist & Visible Recording Indicator**:
   - Gated checklist verifying microphone permissions, location permissions, battery level (>15%), and storage space (>100MB).
   - High-contrast visual recording indicator ("RECORDING IN PROGRESS" with red flashing badge) to prevent covert recording.

4. **Offline Queue State Machine (F5)**:
   - Client-generated UUID idempotency key.
   - Formal transition rules in `QueueStateMachine.canTransition`:
     - Disallows jumping from `DRAFT` to `UPLOADING` without recording.
     - Allows `WITHDRAWN` and `PURGED` transitions from any active state to uphold statutory DPDP withdrawal rights.
     - Exponential backoff transitions via `FAILED_RETRYABLE`.

## Verification
- Unit and widget test suite (`mobile/test`) passes with 6/6 tests passing:
  - `widget_test.dart` (Home screen and language selector rendering).
  - `queue_state_machine_test.dart`:
    - Valid forward transitions pass.
    - Retryable failure transitions pass.
    - Illegal jump transitions fail closed.
    - Consent withdrawal permitted from any state.
    - Airplane-mode simulation test: records offline, simulates network drop, restarts, and processes without duplicate creation.
- Code analysis (`flutter analyze`) reports **No issues found!**

