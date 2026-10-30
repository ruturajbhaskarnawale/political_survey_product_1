# Auth, Roles, Consent & Withdrawal Audit

**Audit Date**: 2026-10-29  
**Target Codebase**: `mobile/lib/`  
**Auditor**: Senior Security Reviewer & Privacy Architect  
**Governing Standards**: OWASP Mobile Top 10 (M1 Credential Hygiene, M4 Insecure Authentication, M8 Insufficient Cryptography), India Digital Personal Data Protection (DPDP) Act 2023 / Rules 2025  

---

## 1. Authentication & Role Enforcement Audit

### 1.1 How Roles Are Obtained and Enforced
- **Product Requirement**: Roles must be strictly server-derived, embedded in cryptographically signed tokens (JWTs), and immutable on the client. Users must NEVER be allowed to choose or escalate their role.
- **Code Inspection**:
  - [login_screen.dart:22](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/auth/presentation/login_screen.dart#L22): `UserRole _selectedRole = UserRole.surveyor;`
  - [login_screen.dart:141-173](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/auth/presentation/login_screen.dart#L141-L173):
    ```dart
    DropdownButtonFormField<UserRole>(
      initialValue: _selectedRole,
      decoration: const InputDecoration(labelText: 'Assigned Role'),
      items: const [
        DropdownMenuItem(value: UserRole.surveyor, child: Text('Field Surveyor')),
        DropdownMenuItem(value: UserRole.supervisor, child: Text('Field Supervisor')),
        DropdownMenuItem(value: UserRole.analyst, child: Text('Campaign Analyst')),
        DropdownMenuItem(value: UserRole.admin, child: Text('System Administrator')),
      ],
      onChanged: (role) { if (role != null) setState(() => _selectedRole = role); },
    )
    ```
  - [settings_screen.dart:318-360](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/settings/presentation/settings_screen.dart#L318-L360):
    ```dart
    ListTile(
      title: const Text('Role Switcher (Pilot Demo)'),
      trailing: DropdownButton<UserRole>(
        value: user?.role ?? UserRole.surveyor,
        items: const [
          DropdownMenuItem(value: UserRole.surveyor, child: Text('Surveyor')),
          DropdownMenuItem(value: UserRole.supervisor, child: Text('Supervisor')),
          DropdownMenuItem(value: UserRole.analyst, child: Text('Analyst')),
          DropdownMenuItem(value: UserRole.admin, child: Text('Admin')),
        ],
        onChanged: (newRole) {
          if (newRole != null) {
            ref.read(authProvider.notifier).switchRole(newRole);
          }
        },
      ),
    )
    ```
  - [auth_notifier.dart:68-81](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/auth/presentation/auth_notifier.dart#L68-L81):
    ```dart
    void switchRole(UserRole newRole) {
      if (state.user != null) {
        state = state.copyWith(user: AuthUser(... role: newRole ...));
      }
    }
    ```
- **Audit Verdict: CRITICAL PRIVILEGE ESCALATION VULNERABILITY**:
  1. Any user can sign in as a Field Surveyor, open Settings, select `System Administrator` from the dropdown, and immediately gain access to supervisor QA review queues, QA correction dialogs, and admin capabilities.
  2. The client accepts self-asserted roles with zero server verification or cryptographic token validation.

---

### 1.2 Token Storage & Session Persistence
- **Code Inspection**:
  - [secure_token_storage.dart](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/security/secure_token_storage.dart): Defines `SecureTokenStorage` backed by `FlutterSecureStorage` with methods `saveAuthSession`, `getAccessToken`, `getRefreshToken`, `clearSession`.
  - **Grep Verification Across Entire `mobile/lib`**:
    `SecureTokenStorage` is **never instantiated, called, or referenced** in `auth_notifier.dart`, `login_screen.dart`, or anywhere in the auth lifecycle.
  - [auth_notifier.dart:30-33](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/auth/presentation/auth_notifier.dart#L30-L33): State is kept purely in RAM:
    ```dart
    @override
    AuthState build() => const AuthState(user: null);
    ```
- **Audit Verdict: CRITICAL**:
  1. Tokens are neither generated nor stored.
  2. Relaunching the app wipes the user session, forcing a fresh login.
  3. No offline session recovery is possible.

---

### 1.3 Token Refresh & Session Expiry
- **Code Inspection**:
  - [api_client.dart:32-35](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/network/api_client.dart#L32-L35):
    ```dart
    onError: (DioException error, handler) async {
      // Token refresh logic can be handled here on 401
      return handler.next(error);
    }
    ```
- **Audit Verdict: ABSENT**:
  - Token refresh on HTTP 401 Unauthorized is an empty placeholder comment.
  - If a JWT expires while a surveyor is in the field, API calls fail with no recovery or re-authentication challenge.

---

### 1.4 Offline Behaviour & Session Policy
- **Product Question 4**: How long may a surveyor stay signed in offline?
- **Code Reality**:
  - The codebase has **zero offline session tracking**, zero expiration timestamps, and zero offline validity windows.
  - Because auth is in-memory only, offline persistence lasts only until the app process is terminated.
- **Recommendation**: Implement an encrypted offline session cache with a configurable TTL (e.g. 72 hours / 7 days per campaign policy), requiring biometrics/PIN app lock to unlock offline.

---

### 1.5 App Lock (PIN / Biometric)
- **User Answer 6**: App lock (PIN or biometric) requested: **"yes"**.
- **Code Inspection**:
  - Searching for `local_auth`, `biometric`, or `pin` across `pubspec.yaml` and `mobile/lib/` yields **zero occurrences**.
- **Audit Verdict: ABSENT**:
  - No app lock screen, no PIN entry, and no biometric prompt exists.

---

### 1.6 Logout Handling of Unsynced Data
- **Code Inspection**:
  - [settings_screen.dart:448-452](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/settings/presentation/settings_screen.dart#L448-L452):
    ```dart
    onPressed: () {
      ref.read(authProvider.notifier).logout();
      context.go('/login');
    }
    ```
  - [sync_daemon_service.dart:140-142](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/queue/domain/sync_daemon_service.dart#L140-L142):
    ```dart
    bool canSafelyLogout() {
      return state.pendingCount == 0;
    }
    ```
- **Audit Verdict: CRITICAL DATA LOSS HAZARD**:
  - `canSafelyLogout()` is never called.
  - A surveyor with 10 pending recordings in their offline queue can tap "Sign Out", which destroys the in-memory database and logs out without a confirmation dialog or warning.

---

## 2. Consent & Withdrawal Audit

### 2.1 Consent Record Schema & Persistence
- **Code Inspection**:
  - [consent_service.dart:7-25](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/domain/consent_service.dart#L7-L25):
    ```dart
    class ConsentRecord {
      final String consentId;
      final String surveyId;
      final String noticeVersion;
      final String language;
      final String method; // 'tap' or 'verbal'
      final DateTime grantedAt;
      final bool isWithdrawn;
    }
    ```
  - [consent_service.dart:29-35](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/domain/consent_service.dart#L29-L35):
    ```dart
    final Map<String, ConsentRecord> _activeConsents = {};

    void recordConsent(ConsentRecord consent) {
      _activeConsents[consent.surveyId] = consent;
    }
    ```
  - [sqlite_survey_database.dart:26-47](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/core/database/sqlite_survey_database.dart#L26-L47):
    - There is **no dedicated `consent_records` table** in SQLite!
    - Consent fields (`consent_id`, `consent_language`, `consent_notice_version`, `consent_method`, `consent_granted_at`) are flattened into the `survey_queue` table.
- **Audit Verdict: HIGH INTEGRITY DEFECT**:
  - `ConsentService` stores active consents in a volatile Dart `Map<String, ConsentRecord>`.
  - If a surveyor grants consent on `/consent`, pushes to `/checklist`, and the app process restarts, `hasValidConsent(surveyId)` returns `false`, blocking recording even though the citizen agreed.
  - No tamper-proof cryptographic signature is attached to the consent record.

---

### 2.2 Consent Method, Reference Code & Contact Assignment
- **User Answer 1**: "the survey will saved contact alsigne to the recording. and consent lette should be genrated on app surveyove will send to the number which will be manual for now."
- **Code Inspection**:
  - `consentMethod` is hardcoded to `'affirmative_tap'` ([consent_screen.dart:147](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/presentation/consent_screen.dart#L147), [recording_screen.dart:123](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/recording/presentation/recording_screen.dart#L123)). No verbal consent or paper reference method exists.
  - `SurveyQueueItem`, `ConsentRecord`, and `EvidenceBundle` have **zero fields for respondent contact number**.
  - No reference code or receipt generator exists in `features/consent/`.
- **Audit Verdict: MAJOR GAP AGAINST USER SPECIFICATION**:
  - Missing respondent phone/contact field.
  - Missing consent receipt generation.
  - Missing manual SMS / WhatsApp sharing intent.

---

### 2.3 Decline Consent Handling
- **Code Inspection**:
  - [consent_screen.dart:134-137](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/presentation/consent_screen.dart#L134-L137):
    ```dart
    onDecline: () {
      ref.read(consentGrantedProvider.notifier).setConsent(false);
      context.pop();
    }
    ```
- **Audit Verdict: DEFECT**:
  - Declining consent silently pops to `HomeScreen`.
  - No decline record is saved to SQLite or uploaded to backend for non-PII refusal tracking.

---

### 2.4 Citizen Consent Withdrawal & Audio Destruction
- **Code Inspection**:
  - [settings_screen.dart:79-89](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/settings/presentation/settings_screen.dart#L79-L89):
    ```dart
    onPressed: () {
      Navigator.pop(ctx);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Consent withdrawal recorded. Audio destruction queued.'),
          backgroundColor: AppColors.statusError,
        ),
      );
    }
    ```
  - [consent_service.dart:43-58](file:///c:/Users/rutur/Downloads/AI_Political_Survey_Demo.zip/AI_Political_Survey_Demo/mobile/lib/features/consent/domain/consent_service.dart#L43-L58):
    ```dart
    Future<void> withdrawConsent(String surveyId) async {
      ...
      await _db.updateState(surveyId, QueueState.withdrawn);
    }
    ```
- **Audit Verdict: CRITICAL COMPLIANCE VIOLATION (DPDP ACT 2023)**:
  1. The withdrawal dialog in `SettingsScreen` is a complete dummy stub. It never calls `withdrawConsent(surveyId)`.
  2. Even if `withdrawConsent()` were called:
     - It only updates the queue state in SQLite to `QueueState.withdrawn`.
     - **It NEVER deletes the local audio file from disk (`File.delete()`)!**
     - **It NEVER calls a backend withdrawal API to purge audio from cloud storage!**
     - **It NEVER records an immutable audit log entry for the withdrawal event!**
  3. The citizen's right to unconditional consent withdrawal is completely unfulfilled.

