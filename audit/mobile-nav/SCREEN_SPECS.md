# Screen Specifications & UI Contracts

**Status**: Approved Specification (Stage 2)  
**Standard**: Single Uniform Contract Template per Screen  

---

## Screen Specification Template Structure
Every screen specification adheres strictly to the following 13-point contract:
1. **Screen ID & Title**: Identifier and canonical screen name.
2. **Purpose**: Core functional and UX objective.
3. **Role Access**: Minimum user privilege required (`Public`, `Surveyor`, `Supervisor`, `Admin`).
4. **Entry & Exit**: Where user enters from and available navigation exits.
5. **Data Displayed**: Specific models, fields, and metrics rendered on screen.
6. **Actions & User Interactions**: Taps, inputs, toggles, gestures, and button handlers.
7. **Text Wireframe**: Structured ASCII representation of the visual layout.
8. **Handled States**: Loading, Empty, Error, Offline, Permission Denied, Partial Data.
9. **Form Validation Rules**: Input validations, boundary checks, and error messages.
10. **Localization Copy Keys**: ARB keys for all static and parameterized text strings.
11. **Accessibility Notes**: Semantics labels, minimum 48dp touch targets, TalkBack focus order, text scaling $\le 200\%$.
12. **Analytics-Free Audit Event List**: Immutable audit events emitted to local database.
13. **Acceptance Criteria**: Verifiable assertions for QA and automated testing.

---

### SCR-SYS-01: Splash & Startup Gate

- **Purpose**: Verify device integrity, load secure tokens, run database migrations, enforce forced updates, and route to lock, login, or home.
- **Role Access**: Public.
- **Entry & Exit**:
  - *Entry*: Application launch / cold start.
  - *Exit*: `/onboarding` (first run), `/login` (no session), `/lock` (session valid & app locked), `/home` (unlocked session), `/maintenance` (blocked version).
- **Data Displayed**: App logo, version string (`v1.0.0+1`), initialization spinner.
- **Actions**: None (automated system progression).
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  |                                                   |
  |                                                   |
  |                 [ App Shield Icon ]               |
  |                Field Survey Engine                |
  |                                                   |
  |                     ( Spinner )                   |
  |            Initializing secure storage...         |
  |                                                   |
  |                                                   |
  |                     v1.0.0 (Prod)                 |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Loading*: Displays spinner while reading secure storage and opening SQLite database.
  - *Error*: Database corruption or secure storage error displays fatal retry dialog.
  - *Offline*: Fully supported; offline session restored without network check.
- **Form Validation**: N/A.
- **Localization Copy Keys**: `splashInitializing`, `splashVersion`, `splashInitError`.
- **Accessibility Notes**: Semantics announcement: "Field Survey Engine starting up".
- **Audit Event List**: `app_launched { timestamp, app_version, platform }`.
- **Acceptance Criteria**:
  1. Completes initialization in $<800\text{ms}$ on low-end Android devices.
  2. Directs to `/lock` if authenticated and idle timeout expired.
  3. Directs to `/login` if no secure token found.

---

### SCR-SYS-02: App Lock / PIN Verification

- **Purpose**: Prevent unauthorized access to offline resident survey data when device is unattended.
- **Role Access**: Authenticated Surveyor / Supervisor.
- **Entry & Exit**:
  - *Entry*: Triggered automatically on launch or when backgrounded $>5\text{ minutes}$.
  - *Exit*: Returns to previous active route upon successful unlock; emergency sign-out navigates to `/login`.
- **Data Displayed**: User avatar initial, user name, masked PIN entry indicators (6 dots), biometric prompt button.
- **Actions**:
  - Enter numeric PIN via keypad.
  - Tap "Use Biometrics" (Fingerprint / Face Unlock).
  - Tap "Forgot PIN / Emergency Sign Out" (clears session with confirmation).
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  |                  [ Lock Icon ]                    |
  |                  Enter App PIN                    |
  |             Priya Sharma (Surveyor)               |
  |                                                   |
  |                   *  *  *  *  *  *                |
  |                                                   |
  |                  [ 1 ] [ 2 ] [ 3 ]                |
  |                  [ 4 ] [ 5 ] [ 6 ]                |
  |                  [ 7 ] [ 8 ] [ 9 ]                |
  |                  [Bio] [ 0 ] [Del]                |
  |                                                   |
  |            [ Emergency Sign Out ]                 |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Error*: Shake animation + "Incorrect PIN. 4 attempts remaining."
  - *Locked*: After 5 failed attempts, enforces 30-second backoff timer.
  - *Offline*: Fully operational offline; validates against salt-hashed PIN in secure storage.
- **Form Validation**: 6-digit numeric length required.
- **Localization Copy Keys**: `appLockTitle`, `appLockSubtitle`, `appLockIncorrectPin`, `appLockTooManyAttempts`.
- **Accessibility Notes**: Numeric keypad buttons have min 56dp height and explicit digit semantics.
- **Audit Event List**: `app_unlocked { method: 'pin'|'biometric', timestamp }`, `app_lock_failed { attempts }`.
- **Acceptance Criteria**:
  1. Biometric prompt displays automatically if hardware biometric sensor is available.
  2. Correct PIN unlocks immediately within $<100\text{ms}$.
  3. Emergency Sign Out prompts warning if unsynced surveys exist.

---

### SCR-AUTH-02: Surveyor Sign-In (Redesigned)

- **Purpose**: Authenticate surveyor via secure central credentials, receive server-signed JWT with server-assigned role.
- **Role Access**: Public.
- **Entry & Exit**:
  - *Entry*: Splash gate, logout, or session expired.
  - *Exit*: `/campaign-select` (on success) or `/home` (if single campaign).
- **Data Displayed**: App title, email field, password field with visibility toggle, network status badge.
- **Actions**:
  - Enter email and password.
  - Toggle password visibility.
  - Tap "Sign In".
  - Tap "Forgot Password / Help".
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  |                [ Shield Crest ]                   |
  |               Field Survey Engine                 |
  |        Sign in with operational credentials       |
  |                                                   |
  |  [ Email Address ]                                |
  |  priya.sharma@fieldsurvey.internal                |
  |                                                   |
  |  [ Password ]                                     |
  |  ********************             [ Eye Icon ]    |
  |                                                   |
  |  ( ! Role assigned by server upon sign-in )       |
  |                                                   |
  |  [============ SIGN IN BUTTON ============]       |
  |                                                   |
  |          Need help? Contact Supervisor            |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Loading*: Disables fields, shows progress indicator on button.
  - *Error*: Displays server error banner ("Invalid credentials", "Account inactive").
  - *Offline*: Displays warning banner: "First sign-in requires internet connectivity."
- **Form Validation**: Valid email format; password minimum 8 characters.
- **Localization Copy Keys**: `loginTitle`, `loginSubtitle`, `emailLabel`, `passwordLabel`, `signInButton`, `loginOfflineError`.
- **Accessibility Notes**: Input fields have `autofillHints: [AutofillHints.email, AutofillHints.password]`.
- **Audit Event List**: `login_attempted { email }`, `login_success { user_id, role, tenant_id }`.
- **Acceptance Criteria**:
  1. **Zero role selector dropdown**: Role is parsed strictly from server response JWT.
  2. Tokens stored in hardware `SecureTokenStorage` upon HTTP 200.
  3. Enforces 72-hour offline expiration timestamp.

---

### SCR-FLOW-01: Household & Assignment Selection

- **Purpose**: Establish territorial context before starting a survey (assigned target vs free-form).
- **Role Access**: Field Surveyor.
- **Entry & Exit**:
  - *Entry*: Home Screen "Start Survey" CTA.
  - *Exit*: `/survey/new/consent` on selection, or `/home` on cancel.
- **Data Displayed**: Current campaign name, ward name, list of assigned households (address, head of house, status), "Free-Form Survey" card (if enabled).
- **Actions**:
  - Select assigned household card from list.
  - Tap "Start Unassigned / Free-form Household".
  - Search/filter household by address or house number.
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  | <- Cancel        Household Selection              |
  | Campaign: Pune South Civic 2026 • Ward 42         |
  |                                                   |
  | [ Search household address... ]                   |
  |                                                   |
  | [ + Start Free-Form / Walk-in Household ]         |
  |                                                   |
  | Assigned Targets (12 Remaining):                  |
  | +-----------------------------------------------+ |
  | | House #402, Shanti Nagar, Lane 3              | |
  | | Head: Ramesh Kulkarni • Status: Pending       | |
  | +-----------------------------------------------+ |
  | | House #405, Shanti Nagar, Lane 3              | |
  | | Head: Anjali Patil • Status: Pending          | |
  | +-----------------------------------------------+ |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Empty*: "No pending assigned households. Free-form surveys permitted."
  - *Offline*: Uses cached SQLite assignment targets.
- **Form Validation**: Free-form requires entering house/door number or Landmark notes.
- **Localization Copy Keys**: `assignmentTitle`, `assignedTargets`, `freeformButton`, `searchHousehold`.
- **Accessibility Notes**: List items have `accessibilityLabel: 'Household 402, Ramesh Kulkarni, Pending'`.
- **Audit Event List**: `survey_initiated { mode: 'assigned'|'freeform', target_id, surveyor_id }`.
- **Acceptance Criteria**:
  1. Assigns unique client-generated UUID as `survey_id`.
  2. Binds target metadata into active survey state.

---

### SCR-FLOW-02: Respondent Language & DPDP Notice

- **Purpose**: Deliver statutory DPDP Act consent notice in respondent's preferred language and capture affirmative consent or refusal.
- **Role Access**: Field Surveyor.
- **Entry & Exit**:
  - *Entry*: `/survey/new/assignment`.
  - *Exit*: `/survey/new/receipt` (Agree) or `/home` (Decline with audit record).
- **Data Displayed**: Language selector pills, notice title, purpose, data collected, retention schedule, withdrawal rights, DPO contact.
- **Actions**:
  - Select respondent spoken language (English, Hindi, Marathi).
  - Scroll through statutory notice clauses.
  - Tap "Agree and Record" (Affirmative consent).
  - Tap "Do Not Record" (Refusal).
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  | <- Exit           DPDP Consent Notice             |
  |                                                   |
  | Respondent Language: [ English ] [ हिन्दी ] [ मराठी ] |
  |                                                   |
  | +-----------------------------------------------+ |
  | | Purpose: Collecting citizen opinions on local | |
  | | civic facilities and infrastructure.          | |
  | |                                               | |
  | | Data Collected: Voice recording, approximate  | |
  | | location coordinates, civic issues stated.    | |
  | |                                               | |
  | | Retention: Audio stored 30 days; anonymized   | |
  | | transcripts retained 180 days per policy.     | |
  | |                                               | |
  | | Withdrawal: Unconditional right to withdraw   | |
  | | at any time via DPO hotline using your code.  | |
  | +-----------------------------------------------+ |
  |                                                   |
  | [ Do Not Record ]       [ Agree and Record ]      |
  | (Equal visual prominence per DPDP regulations)    |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Decline Dialog*: Opens refusal reason modal ("Busy", "Declined audio", "Safety concerns"). Logs non-PII decline event and returns safely to `/home`.
- **Form Validation**: Language must be selected; notice version stamped.
- **Localization Copy Keys**: `consentTitle`, `purposeHeading`, `dataCollectedHeading`, `retentionHeading`, `agreeButton`, `declineButton`.
- **Accessibility Notes**: Buttons must have identical 54dp heights, equal border widths, and identical text styling.
- **Audit Event List**: `consent_granted { survey_id, notice_version, lang }`, `consent_declined { survey_id, reason }`.
- **Acceptance Criteria**:
  1. Equal visual weight buttons verified.
  2. Refusal records non-PII decline to local database before exiting.

---

### SCR-FLOW-03: Consent Receipt & Contact Registration

- **Purpose**: Capture respondent's 10-digit mobile number, assign to recording, generate verifiable reference code, and share manual consent letter.
- **Role Access**: Field Surveyor.
- **Entry & Exit**:
  - *Entry*: `/survey/new/consent` (on consent granted).
  - *Exit*: `/survey/new/precheck` on confirm.
- **Data Displayed**: Unique 8-character withdrawal reference code, 10-digit Indian mobile number input, preview of consent letter receipt, manual send button.
- **Actions**:
  - Enter respondent 10-digit phone number.
  - Tap "Send Consent Letter (SMS / WhatsApp)" -> triggers Android Share Sheet with pre-filled receipt template.
  - Tap "Skip Sharing (Citizen Declined Number)" -> flags survey as anonymous code only.
  - Tap "Proceed to Pre-Check".
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  | <- Back           Consent Receipt                 |
  | Reference Code: PNE-7829-X                        |
  |                                                   |
  | Citizen Mobile Number (for withdrawal receipt):   |
  | +91 [ 9 8 7 6 5 4 3 2 1 0 ]                       |
  |                                                   |
  | Consent Letter Preview:                           |
  | +-----------------------------------------------+ |
  | | "Govt Field Survey: Thank you for your consent.| |
  | | Ref: PNE-7829-X. To withdraw or delete audio, | |
  | | call DPO Hotline: 1800-XXX-XXXX with your code."|
  | +-----------------------------------------------+ |
  |                                                   |
  | [ Send Receipt via SMS / WhatsApp ]               |
  |                                                   |
  | [========== PROCEED TO PRE-CHECK ==========]       |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Validation Error*: Red border if phone number is not 10 digits.
- **Form Validation**: If entered, must be valid 10-digit numeric (`^[6-9]\d{9}$`).
- **Localization Copy Keys**: `receiptTitle`, `refCodeLabel`, `mobileNumberLabel`, `sendReceiptButton`, `proceedPrecheck`.
- **Accessibility Notes**: Phone input has `keyboardType: TextInputType.phone`.
- **Audit Event List**: `receipt_generated { survey_id, ref_code, has_phone: bool }`.
- **Acceptance Criteria**:
  1. Generates human-readable reference code.
  2. Native Android share intent triggers correctly.
  3. Phone number is saved encrypted in SQLite.

---

### SCR-FLOW-05: Demographics & Structured Questions

- **Purpose**: Capture demographic weighting tags and multiple-choice survey questions prior to (or alongside) voice interview.
- **Role Access**: Field Surveyor.
- **Entry & Exit**:
  - *Entry*: `/survey/new/precheck`.
  - *Exit*: `/survey/new/record` (conduct audio interview) or `/survey/new/review` (skip audio / structured-only).
- **Data Displayed**: Demographic selectors (Age bracket, Gender, Locality), 3-5 structured multiple-choice campaign questions.
- **Actions**:
  - Tap chips for Age bracket: `18-25`, `26-40`, `41-60`, `60+`.
  - Tap chips for Gender: `Female`, `Male`, `Other`, `Prefer not to say`.
  - Select radio options for structured policy questions.
  - Tap "Proceed with Audio Interview" (Recommended).
  - Tap "Submit Structured Survey Only (No Audio)".
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  | <- Back        Demographics & Questions           |
  |                                                   |
  | Demographic Tags (For Sample Weighting):          |
  | Age Bracket:                                      |
  | ( 18-25 )  ( 26-40 )*  ( 41-60 )  ( 60+ )         |
  |                                                   |
  | Gender:                                           |
  | ( Female )*  ( Male )  ( Other )  ( Skip )        |
  |                                                   |
  | Structured Issues (Select primary concern):       |
  | [x] Drinking Water Availability                   |
  | [ ] Road Conditions & Potholes                    |
  | [ ] Waste Management & Garbage Clearance          |
  |                                                   |
  | [======= PROCEED WITH AUDIO INTERVIEW =======]    |
  |                                                   |
  |     [ Skip Audio: Save Structured Data Only ]     |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Validation*: Demographics required unless "Skip" is explicitly selected.
- **Form Validation**: At least one primary issue selected.
- **Localization Copy Keys**: `demographicsTitle`, `ageLabel`, `genderLabel`, `primaryIssueLabel`, `proceedAudioButton`.
- **Accessibility Notes**: Chips use Radio/ChoiceChip widgets with semantic selected states.
- **Audit Event List**: `structured_answers_saved { survey_id, age_bracket, gender }`.
- **Acceptance Criteria**:
  1. Stores demographic tags in SQLite survey record.
  2. Allows surveyor to proceed either with audio or form-only.

---

### SCR-FLOW-06: Field Interview Recording (Hardened)

- **Purpose**: Record live audio interview (16kHz WAV), enforce 10-minute cap, track amplitude waveform, compute SHA-256 evidence hash, protect against accidental exit.
- **Role Access**: Field Surveyor.
- **Entry & Exit**:
  - *Entry*: `/survey/new/questions`.
  - *Exit*: `/survey/new/review` on stop/submit; `AbandonDialog` on back gesture.
- **Data Displayed**: Prominent anti-covert recording badge, 56sp tabular timer (`04:32`), 10-minute cap notice, live amplitude waveform, real-time SHA-256 hash preview upon stop.
- **Actions**:
  - Tap microphone button to Start / Stop recording.
  - Tap "Save & Proceed to Review".
  - Attempt back gesture -> triggers `PopScope` abandon confirmation dialog.
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  | [!] POP-GUARD      Field Recording                |
  |                                                   |
  |        [ * RECORDING IN PROGRESS * ]              |
  |                                                   |
  |                    04:32                          |
  |            Max duration cap: 10:00                |
  |                                                   |
  |      |||||||||||||||||||||||||||||||||||||        |
  |                ( Waveform View )                  |
  |                                                   |
  |                  [ ( STOP ) ]                     |
  |                                                   |
  | Evidence Hash Preview:                            |
  | SHA-256: 785b0751fc2c53dc14a4ce3d800e69ef9c...    |
  | Size: 1.4 MB WAV • Location: Fix Captured         |
  |                                                   |
  | [========== SAVE & REVIEW INTERVIEW ==========]   |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Interruption*: Detects incoming call or backgrounding via `WidgetsBindingObserver`; automatically checkpoints audio file and pauses timer.
  - *Auto-Cap*: Reaching 10:00 triggers automatic stop and saves audio bundle.
- **Form Validation**: Minimum recording length $\ge 5\text{ seconds}$ to prevent empty files.
- **Localization Copy Keys**: `recordingTitle`, `recordingActive`, `timerMaxNotice`, `saveReviewButton`, `abandonTitle`, `abandonConfirm`.
- **Accessibility Notes**: Microphone button has `Semantics(label: 'Stop recording interview')`. Timer uses tabular figures.
- **Audit Event List**: `recording_started { survey_id, start_time }`, `recording_stopped { duration, file_size, sha256 }`.
- **Acceptance Criteria**:
  1. `PopScope` prevents accidental exit without explicit confirmation.
  2. SHA-256 computed on genuine bytes on disk.
  3. No fallback dummy hashes allowed in release mode.

---

### SCR-FLOW-07: Survey Review & Integrity Enqueue

- **Purpose**: Review complete survey record (demographics, audio evidence integrity, GPS fix, consent receipt) before final enqueue.
- **Role Access**: Field Surveyor.
- **Entry & Exit**:
  - *Entry*: `/survey/new/record` or `/survey/new/questions`.
  - *Exit*: `/survey/new/complete` on Enqueue; back returns to edit/re-record.
- **Data Displayed**: Survey summary card, audio file size and duration, SHA-256 fingerprint, GPS verification badge, consent reference code.
- **Actions**:
  - Tap "Confirm & Enqueue Survey".
  - Tap "Re-record Audio" (prompts to replace audio file).
  - Tap "Edit Demographics".
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  | <- Edit            Review & Enqueue               |
  |                                                   |
  | Household: House #402, Ward 42                    |
  | Consent Ref: PNE-7829-X (Phone: +91 9876543210)   |
  | Demographics: Age 26-40, Female                   |
  |                                                   |
  | Evidence Integrity Summary:                       |
  | +-----------------------------------------------+ |
  | | [ Check ] Audio: 04:32 (1.4 MB WAV)           | |
  | | [ Check ] SHA-256: 785b0751fc2c53dc14a...     | |
  | | [ Check ] GPS Accuracy: 4.2m (Territory OK)   | |
  | +-----------------------------------------------+ |
  |                                                   |
  | [ Re-record Audio ]        [ Edit Answers ]       |
  |                                                   |
  | [======== CONFIRM & ENQUEUE TO OFFLINE ========]  |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Saving*: Updates SQLite queue item to `QueueState.queued`, triggers background sync daemon.
- **Form Validation**: All integrity checks must be green.
- **Localization Copy Keys**: `reviewTitle`, `integritySummary`, `confirmEnqueueButton`, `rerecordButton`.
- **Accessibility Notes**: Checkmarks pair color with text ("Verified", "Fix Captured").
- **Audit Event List**: `survey_enqueued { survey_id, queue_state: 'QUEUED' }`.
- **Acceptance Criteria**:
  1. Atomically commits record to persistent SQLite database.
  2. Directs to `/survey/new/complete`.

---

### SCR-SURV-01: Unified Surveys Hub (Queue & History)

- **Purpose**: Manage offline upload queue, view sync progress, trigger manual retries, and browse past verified surveys.
- **Role Access**: Field Surveyor, Supervisor, Admin.
- **Entry & Exit**:
  - *Entry*: Bottom Navigation Bar Tab 1 (`/surveys`).
  - *Exit*: Tap item -> `/surveys/:id` (Detail View).
- **Data Displayed**:
  - Segmented header: `Offline Queue (3)` | `Completed History (18)`.
  - Queue items: Survey ID, duration, status pill (`QUEUED`, `UPLOADING`, `RETRYABLE`), retry action.
  - History items: Survey date, ward, consent status, sync confirmation badge.
- **Actions**:
  - Switch tabs between Queue and History.
  - Tap survey item to view Detail screen.
  - Tap "Sync All Now" to manually trigger upload daemon.
  - Tap "Retry" on a retryable failed item.
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  | Surveys Hub                               [ Sync ]|
  | [== Offline Queue (3) ==]  [ History (18) ]       |
  |                                                   |
  | Pending Uploads:                                  |
  | +-----------------------------------------------+ |
  | | Survey: PNE-7829-X • House #402               | |
  | | [ UPLOADING (45%) ] • 1.4 MB • Marathi        | |
  | +-----------------------------------------------+ |
  | | Survey: PNE-7828-A • House #398               | |
  | | [ RETRYABLE ERROR ] • 2.1 MB • [ Retry ]      | |
  | +-----------------------------------------------+ |
  | | Survey: PNE-7827-C • Walk-in                  | |
  | | [ QUEUED ] • 0.9 MB • Hindi                   | |
  | +-----------------------------------------------+ |
  |                                                   |
  | [=========== SYNC ALL NOW (3 PENDING) ==========] |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Empty Queue*: "All surveys synced to cloud. Offline queue empty."
  - *Syncing*: Progress ring on uploading items.
- **Form Validation**: N/A.
- **Localization Copy Keys**: `surveysHubTitle`, `queueTab`, `historyTab`, `syncAllButton`, `retryButton`.
- **Accessibility Notes**: List items have 56dp minimum touch target and semantic upload progress announcement.
- **Audit Event List**: `manual_sync_triggered { pending_count }`.
- **Acceptance Criteria**:
  1. Tapping any survey item pushes `/surveys/:id`.
  2. Preserves scroll position across tab switches via `StatefulShellRoute`.

---

### SCR-SURV-02: Survey Detail & Status Timeline

- **Purpose**: Inspect complete survey record, audit timeline, and consent proof. For supervisors, provides signed clip playback and AI classification inspection.
- **Role Access**: All Authenticated (View restricted by role).
- **Entry & Exit**:
  - *Entry*: `/surveys` list item or `/review` queue item.
  - *Exit*: Back returns to `/surveys` or `/review`.
- **Data Displayed**:
  - Header: Survey ID, household address, creation timestamp.
  - Status Timeline: `Created` -> `Consent Granted` -> `Recorded` -> `Uploaded` -> `Processed`.
  - Consent Record: Version, method, language, receipt reference code.
  - *Supervisor-Only Section*: AI civic topics, relevance tag, sentiment badge, confidence score, signed audio clip player.
  - *Surveyor Section*: Audio duration, file size, SHA-256 fingerprint (NO AI scores).
- **Actions**:
  - *Supervisor*: Play audio clip with real `just_audio` player; tap "Correct Topic".
  - *All*: View Access Audit Log; tap "Citizen Withdrawal Request".
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  | <- Back           Survey Detail                   |
  | Survey ID: PNE-7829-X • Ward 42 South             |
  |                                                   |
  | Lifecycle Status Timeline:                        |
  | (o) Recorded -> (o) Queued -> (o) Uploaded        |
  |                                                   |
  | Consent & Legal Proof:                            |
  | Notice: v2025.1 • Lang: Marathi • Ref: PNE-7829-X  |
  | Phone: +91 9876543210 (Encrypted)                 |
  |                                                   |
  | Evidence Integrity:                               |
  | Duration: 04:32 • Size: 1.4 MB • SHA-256: 785b... |
  |                                                   |
  | [ IF SUPERVISOR: ]                                |
  | Topic: Water Supply • Conf: 94% • Pos: Neutral    |
  | [ > Play Signed Audio Clip (just_audio) ]         |
  | [ Edit / Correct Topic ]                          |
  |                                                   |
  | [ Citizen Consent Withdrawal Request ]            |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Surveyor View*: AI scores and clip player widgets are completely omitted from widget tree.
- **Form Validation**: N/A.
- **Localization Copy Keys**: `surveyDetailTitle`, `timelineStatus`, `consentProofHeading`, `playClipButton`.
- **Accessibility Notes**: Audio player has accessible play/pause toggle and elapsed time announcements.
- **Audit Event List**: `evidence_accessed { survey_id, user_id, clip_offset }`.
- **Acceptance Criteria**:
  1. Surveyors **cannot** see topic, sentiment, or confidence scores in this view.
  2. Clip playback uses genuine `just_audio` player and writes immutable access log.

---

### SCR-SET-01: Profile, Settings & DPO Contact (Hardened)

- **Purpose**: View operator profile, configure Lite Mode (2GB RAM), manage App Lock PIN, initiate DPO withdrawal support, safely sign out.
- **Role Access**: All Authenticated.
- **Entry & Exit**:
  - *Entry*: Bottom Navigation Bar Tab 3 / 4 (`/profile`).
  - *Exit*: `/login` on Sign Out; `/profile/practice` on practice mode.
- **Data Displayed**: Operator name, server-assigned role badge, tenant ID, active campaign, Lite Mode switch, DPO telephone hotline contact.
- **Actions**:
  - Toggle Lite Mode (2GB RAM profile).
  - Tap "Change App Lock PIN".
  - Tap "Enter Practice Mode".
  - Tap "Sign Out" -> triggers pending upload guard check.
- **Text Wireframe**:
  ```
  +---------------------------------------------------+
  | Profile & Settings                                |
  |                                                   |
  | [ Avatar ]  Priya Sharma                          |
  |             priya.sharma@fieldsurvey.internal     |
  |             Role: FIELD SURVEYOR (Server Verified)|
  |             Tenant: ALPHA • Pune Campaign 2026    |
  |                                                   |
  | Performance & Device:                             |
  | [x] Lite Mode (Optimize for 2GB RAM Devices)      |
  |                                                   |
  | Security & App Lock:                              |
  | [ > ] Change 6-Digit App Lock PIN                 |
  |                                                   |
  | Training & Diagnostics:                           |
  | [ > ] Open Field Practice Mode                    |
  | [ > ] System Diagnostics & Sensors                |
  |                                                   |
  | DPDP Grievance & Citizen Rights:                  |
  | Central DPO Hotline: 1800-555-DPDP (Mon-Fri)      |
  |                                                   |
  | [============= SIGN OUT BUTTON =============]     |
  +---------------------------------------------------+
  ```
- **Handled States**:
  - *Logout Guard*: If `state.pendingCount > 0`, tapping Sign Out opens blocking modal:
    *"You have 3 unuploaded surveys in your offline queue. Signing out will prevent uploads. Sync now or confirm sign out?"*
- **Form Validation**: N/A.
- **Localization Copy Keys**: `profileTitle`, `liteModeLabel`, `changePinLabel`, `practiceModeLabel`, `signOutLabel`, `unsyncedLogoutWarning`.
- **Accessibility Notes**: Switch list tile has clear accessible toggle states.
- **Audit Event List**: `logout_initiated { pending_uploads: int }`.
- **Acceptance Criteria**:
  1. **Zero role switching dropdown**: Role display is read-only.
  2. Blocks or requires strong confirmation before logout if pending surveys exist.

