# ADR 005: Oversight Review Queue, Audit Trails & DPDP Retention Purge

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Mobile & Backend Engineer, Security Reviewer

## Context
Milestone M4 establishes the regulatory oversight, human-in-the-loop auditability, and data lifecycle management required by India's Digital Personal Data Protection (DPDP) Act 2023 and survey methodology rigor:
1. **F7 (Human Review Queue)**: Survey items flagged with low AI confidence (`< 0.70`), contradictory civic signals, or voter disputes must route into an authenticated review queue.
2. **Immutable Audit Trail (`ReviewEvent` & `AccessLog`)**: Every correction must record `reviewer_user_id`, `field_name`, `old_value`, `new_value`, mandatory `reason`, and a server-side timestamp. AI classifications are never overwritten destructively without preserving the lineage.
3. **Automated Retention Purge (`RetentionPolicy`)**: Audio recordings must be automatically purged upon expiry of campaign-defined retention periods (e.g. 30–90 days) while preserving anonymized aggregate survey metrics.
4. **End-to-End DPDP Consent Withdrawal Verification**: At any point, respondent withdrawal requests immediately revoke access, physically purge raw audio artifacts from storage, and mark records status as withdrawn.

## Decisions
1. **Supervisor Review Endpoints & State Model**:
   - `GET /api/v1/oversight/review-queue`: Filters surveys and classifications flagged with `needs_review` within the supervisor's tenant.
   - `POST /api/v1/oversight/review/{classification_id}/correct`: Validates supervisor credentials, creates an immutable `ReviewEvent` row containing the delta, and logs the access in `AccessLog`.

2. **Mobile Review Workflow**:
   - Implemented `SupervisorReviewScreen` (`mobile/lib/features/surveys/supervisor_review_screen.dart`) displaying pending low-confidence classifications, verbatim citizen quotes, confidence scores, and correction dialogs requiring a mandatory reason.
   - Removes resolved items reactively while maintaining offline/online synchronization resilience.

3. **Scheduled & On-Demand Retention Purge Service**:
   - `POST /api/v1/oversight/retention/run-purge`: Queries expired audio objects across all campaign retention policies.
   - Securely unlinks and deletes physical audio files from disk or object storage, sets `is_deleted = True`, and updates the survey record status without corrupting statistical aggregations.

4. **Security & Role-Based Access Controls**:
   - Only users with role `supervisor` or `admin` can access the review queue or execute manual retention runs.
   - Multi-tenant tenant boundary checks fail closed with HTTP 404 for any survey outside the authenticated token context.

## Verification
- Backend tests (`test_oversight_and_retention.py`):
  - Verified supervisor correction creation, `ReviewEvent` logging, and old/new value preservation.
  - Verified automated retention purge unlinking physical files and updating DB state.
- Mobile widget test (`supervisor_review_test.dart`): Verified UI queue rendering, dialog interaction, text entry, and callback invocation with 0 analyzer issues and all tests passing.

