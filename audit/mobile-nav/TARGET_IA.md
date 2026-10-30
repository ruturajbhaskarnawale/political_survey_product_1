# Target Information Architecture & Navigation Model

**Status**: Approved Specification (Stage 2)  
**Target App**: Field Survey Engine (`field_survey_app`)  
**Architecture Paradigm**: Feature-First Clean Architecture, M3 Adaptive Shell, Stateful Shell Routing  

---

## 1. Challenge & Validation of Proposed Structure

### 1.1 Proposed Structure Review
The user prompt proposed the following baseline structure:
- **Entry**: Splash and startup gate → Onboarding (first launch) → Login → Campaign selection → Home. Returning users: Splash → app lock or session restore → Home. Session-expired re-authentication preserves unsynced work.
- **Tabs**: Surveyor (`Home`, `Surveys`, `Profile`); Supervisor & Admin (`Home`, `Surveys`, `Review`, `Profile`). Evidence is inside Survey detail.
- **Survey Flow (fullscreen)**: Start and assignment → Respondent language and consent → Consent receipt → Pre-check → Interview and recording → Review and submit → Completion. Draft recovery for any interrupted step.
- **Survey Detail**: Status timeline, evidence with clip playback, consent record, integrity summary, retry, withdrawal request.
- **Supervisor**: Review queue, review item detail, team overview; define the split with the admin portal.
- **System**: Permission rationale, offline banner, empty and error states, forced update, maintenance.
- **Help**: Practice mode, help, about and diagnostics.

### 1.2 Critique, Improvements & Justifications

1. **Tab Structure: "Surveys" vs "Queue" vs "History"**:
   - *Proposal*: Rename `/queue` to `/surveys` encompassing both active offline queue and historical uploaded surveys.
   - *Improvement*: Adopt a segmented `Surveys` screen with two explicit views:
     - **Tab 1: Offline Queue** (prioritizes pending uploads, sync status, retry actions).
     - **Tab 2: Survey History** (cached list of completed and verified surveys).
   - *Alternative Evaluation & Trade-off*:
     - *Alternative A (Separate Queue and History tabs)*: 5 tabs for surveyors (`Home`, `Queue`, `History`, `Profile`). *Trade-off*: Clutters mobile navigation bar on small devices (<360dp width).
     - *Alternative B (Recommended - Unified Surveys tab with segmented control)*: 3 tabs for surveyors (`Home`, `Surveys`, `Profile`) and 4 tabs for supervisors (`Home`, `Surveys`, `Review`, `Profile`). Clean, adheres to Material 3 standard navigation destination limits (3 to 5 destinations), keeps upload operations easily accessible.
2. **Survey Flow Enhancement: Structured Questions & Demographics**:
   - Per User Answer 2 ("both structured questions and demographic tags as per surveyor choice"), the survey flow cannot jump directly from pre-check to recording.
   - *Refined Flow*: `Assignment / Household` → `Language & Consent` → `Consent Receipt & Share` → `Pre-Check` → `Demographics & Structured Questions` → `Audio Interview & Recording` (Surveyor Choice: Audio + Form or Form-only) → `Review & Submit` → `Completion Dialog`.
3. **Evidence Isolation & Role Boundary**:
   - Evidence clip playback, AI classifications, and confidence metrics are **strictly removed** from the surveyor view.
   - For surveyors, Survey Detail displays: status timeline, duration, timestamp, consent receipt reference, and sync state.
   - For supervisors, Survey Detail displays: AI classification tags, sentiment, evidence clip player, and audit correction actions.
4. **Supervisor Split with Web Admin Portal**:
   - Mobile Supervisor features are strictly operational field tools: Review queue, high-priority fraud flag triage, and in-field classification corrections.
   - Global campaign creation, quota targets, geographic boundary polygon editing, billing, and system user management remain exclusively on the desktop Web Admin Portal.

---

## 2. Target Screen Map

```
App Root
├── System Screens
│   ├── SCR-SYS-01: Splash & Startup Gate (/splash)
│   ├── SCR-SYS-02: App Lock / PIN Verification (/lock)
│   ├── SCR-SYS-03: Forced Update / Maintenance (/maintenance)
│   └── SCR-SYS-04: System Diagnostics & Hardware (/diagnostics)
├── Onboarding & Auth
│   ├── SCR-AUTH-01: Welcome & Device Onboarding (/onboarding)
│   ├── SCR-AUTH-02: Surveyor Login (/login)
│   ├── SCR-AUTH-03: Session Re-Authentication Modal (/reauth)
│   └── SCR-AUTH-04: Campaign & Territory Selection (/campaign-select)
├── Main App Shell (StatefulShellRoute with Persistent NavigationBar)
│   ├── Branch 0: Home (/home)
│   │   ├── SCR-HOME-01: Dashboard, Quota Ring & Quick Actions
│   │   └── SCR-HOME-02: Assigned Tasks & Household Targets (/home/tasks)
│   ├── Branch 1: Surveys Hub (/surveys)
│   │   ├── SCR-SURV-01: Unified Surveys List (Queue & History)
│   │   └── SCR-SURV-02: Survey Detail & Status Timeline (/surveys/:id)
│   ├── Branch 2: Supervisor QA Queue (/review) [Supervisor/Admin Only]
│   │   ├── SCR-REV-01: QA Review Queue
│   │   ├── SCR-REV-02: Review Item Detail & Correction Modal
│   │   └── SCR-REV-03: Supervisor Audit Trail (/review/audit)
│   └── Branch 3: Profile & Settings (/profile)
│       ├── SCR-SET-01: Surveyor Profile & Campaign Info
│       ├── SCR-SET-02: Security, App Lock & Biometrics
│       ├── SCR-SET-03: Offline Sync Preferences & Lite Mode
│       └── SCR-SET-04: Practice Mode (/profile/practice)
└── Active Survey Flow (Root Navigator, Fullscreen, PopScope Guarded)
    ├── SCR-FLOW-01: Household Selection & Assignment Mode (/survey/new/assignment)
    ├── SCR-FLOW-02: Respondent Language & DPDP Notice (/survey/new/consent)
    ├── SCR-FLOW-03: Consent Receipt & Contact Registration (/survey/new/receipt)
    ├── SCR-FLOW-04: Hardware Sensors Pre-Check (/survey/new/precheck)
    ├── SCR-FLOW-05: Demographics & Structured Questions (/survey/new/questions)
    ├── SCR-FLOW-06: Field Interview Recording (/survey/new/record)
    ├── SCR-FLOW-07: Review, Integrity Check & Enqueue (/survey/new/review)
    └── SCR-FLOW-08: Submission Confirmation & Next Step Modal (/survey/new/complete)
```

---

## 3. Target Navigation Diagram

```mermaid
flowchart TD
    subgraph SystemGate ["System & Security Gate"]
        Splash["/splash\nSplash & Startup Gate"]
        Lock["/lock\nBiometric / PIN App Lock"]
        Onboard["/onboarding\nFirst Launch Onboarding"]
        Login["/login\nServer-Validated Login"]
        CampSelect["/campaign-select\nCampaign & Territory"]
    end

    subgraph MainShell ["Main App Shell (StatefulShellRoute)"]
        HomeTab["/home\nDashboard & Assignments"]
        SurveysTab["/surveys\nOffline Queue & History"]
        ReviewTab["/review\nSupervisor QA Queue\n(Supervisor/Admin)"]
        ProfileTab["/profile\nSettings, Sync & Practice"]
    end

    subgraph SurveyFlow ["Fullscreen Active Survey Flow (PopScope Protected)"]
        FlowAssign["/survey/new/assignment\nHousehold & Mode"]
        FlowConsent["/survey/new/consent\nDPDP Notice & Language"]
        FlowReceipt["/survey/new/receipt\nContact & Reference Share"]
        FlowPrecheck["/survey/new/precheck\nHardware Sensors Check"]
        FlowQuestions["/survey/new/questions\nDemographics & Questions"]
        FlowRecord["/survey/new/record\n16kHz WAV Audio Capture"]
        FlowReview["/survey/new/review\nIntegrity Hash & Review"]
        FlowComplete["/survey/new/complete\nEnqueue Confirmation"]
    end

    subgraph SurveyDetail ["Survey Detail & Actions"]
        Detail["/surveys/:id\nTimeline, Metadata & Playback"]
    end

    Splash -->|First Run| Onboard
    Onboard --> Login
    Splash -->|Session Expired| Login
    Splash -->|App Locked| Lock
    Lock -->|PIN/Biometric OK| HomeTab
    Login -->|Authenticated| CampSelect
    CampSelect --> HomeTab

    HomeTab <--> SurveysTab
    HomeTab <--> ReviewTab
    HomeTab <--> ProfileTab
    SurveysTab <--> ReviewTab
    SurveysTab <--> ProfileTab

    HomeTab -->|Start Assigned / Free-form| FlowAssign
    FlowAssign --> FlowConsent
    FlowConsent -->|Consent Granted| FlowReceipt
    FlowConsent -->|Consent Declined| HomeTab
    FlowReceipt -->|Contact Saved| FlowPrecheck
    FlowPrecheck --> FlowQuestions
    FlowQuestions -->|With Audio| FlowRecord
    FlowQuestions -->|Audio Skipped (Surveyor Choice)| FlowReview
    FlowRecord --> FlowReview
    FlowReview --> FlowComplete
    FlowComplete --> SurveysTab

    SurveysTab -->|Select Survey| Detail
    ReviewTab -->|Select Item| Detail
```

