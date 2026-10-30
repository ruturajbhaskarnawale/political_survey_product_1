# ADR 008: Mobile Clean Architecture, Feature-First Layering, and SQLite Persistence

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Lead Flutter Architect, Security & Compliance Lead

## Context
During Milestone M3 and Phase 0 audit, the mobile client demonstrated severe architectural bottlenecks:
1. `mobile/lib/app/app.dart` was a 432-line monolith bundling 5 screens, 4 state notifiers, data models, and routing logic.
2. Production screens (`SurveyResultsViewScreen` for evidence-linked playback and `SupervisorReviewScreen` for QA) were orphaned without route registration.
3. Queue items defaulted to an in-memory database (`InMemorySurveyDatabase`), leading to permanent data loss on app termination in field operations.
4. UI hardcoded English strings, lacked ARB localization, displayed a debug banner, and suffered text wrapping failures on Devanagari/multilingual buttons.
5. Direct navigation to `/record` bypassed consent checks.

## Decisions
1. **Feature-First Layered Architecture**:
   - Decomposed `app.dart` into feature modules: `auth`, `home`, `consent`, `recording`, `queue`, `evidence`, `review`, and `settings`.
   - Each feature is structured with `presentation/`, `domain/`, and `data/` layers. Domain logic remains decoupled from UI frameworks.

2. **Persistent SQLite Database (`SqliteSurveyDatabase`)**:
   - Replaced in-memory default with an encrypted-ready `SqliteSurveyDatabase` storing `SurveyQueueItem` records with schema migrations and ACID compliance.
   - Retained `InMemorySurveyDatabase` strictly for lightweight unit tests.

3. **Centralized GoRouter Shell & Role Gating**:
   - Implemented a persistent `StatefulShellRoute` with an interactive `NavigationBar` (`Home`, `Queue`, `Evidence`, `Review`, `Settings`).
   - Role guard prevents unauthorized surveyors from accessing supervisor QA routes (`/review`).
   - Auth redirect routes unauthenticated sessions to `/login`.
   - Active survey workflow routes (`/consent`, `/checklist`, `/record`) hide the bottom bar to preserve surveyor focus.

4. **Consent-First Fail-Closed Enforcement**:
   - Enforced code-level consent gating inside `_toggleRecording`: recording cannot commence if affirmative consent is absent.
   - Redesigned consent buttons with equal visual weight to eliminate DPDP nudge bias.

5. **Multilingual ARB Localization**:
   - Configured `flutter_localizations` with native `.arb` definitions for English (`en`), Hindi (`hi`), and Marathi (`mr`).

## Verification
- `dart analyze mobile/lib`: 0 issues found.
- `flutter test`: All unit, queue state machine, evidence clip playback, and supervisor review tests passing.

