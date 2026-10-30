# Open Questions & Decisions for Gate 1

**Audit Date**: 2026-10-29  
**Stage**: Stage 1 (Audit & Verification)  
**Target Project**: Field Survey Mobile Engine  

The following open questions are consolidated for the product owner, technical lead, and security team to resolve before proceeding to Stage 2 (Fix Plan implementation).

---

## 1. Auth & Session Management

1. **Offline Session Duration (Prompt Question 4 Follow-up)**:
   - *Context*: Question 4 ("How long may a surveyor stay signed in offline?") was left blank in the initial responses.
   - *Question*: What is the maximum permitted offline session window before mandatory re-authentication against the central server?
   - *Options*:
     - **Option A (Recommended)**: 72 hours (3 business days), suitable for multi-day rural field surveys.
     - **Option B**: 24 hours (daily re-sync).
     - **Option C**: 7 days (extended remote campaigns).
   - *Policy impact*: Determines JWT refresh token expiration and local encryption key rotation policy.

2. **App Lock Timeout & Authentication Fallback**:
   - *Context*: App lock (PIN or biometric) was confirmed as required ("yes" to Question 6).
   - *Question*: What is the idle timeout trigger for the app lock, and what is the fallback if biometrics fail or are not enrolled on low-end Android devices?
   - *Recommended*: 5 minutes of background inactivity triggers biometric prompt with a mandatory 6-digit offline fallback PIN set during onboarding.

---

## 2. Consent, Respondent Contact & Withdrawal Mechanics

3. **Respondent Contact Number Capture & Privacy Scope**:
   - *Context*: User specified: *"the survey will saved contact alsigne to the recording. and consent lette should be genrated on app surveyove will send to the number which will be manual for now."*
   - *Questions*:
     - (a) What specific contact field should be captured? (e.g., 10-digit Indian Mobile Number via SMS / WhatsApp).
     - (b) Should this number be hashed or masked in local survey logs to prevent surveyor snooping, or does the surveyor need full plaintext access to send the manual consent letter?
     - (c) What sharing mechanism should the app trigger for the manual send? (e.g., Android Share Sheet / intent opening SMS app with pre-filled receipt template and unique withdrawal reference code).

4. **Respondent-Facing Withdrawal Channel**:
   - *Context*: Citizens who have no app need a way to withdraw consent later using their reference code and contact number.
   - *Questions*:
     - Will the admin portal or a public citizen-facing web page (`https://fieldsurvey.gov.in/withdraw`) host the self-serve withdrawal form where citizens enter their phone number and reference code?
     - Or will withdrawal requests be received via phone call to a central DPO hotline and keyed into the portal by a supervisor?

---

## 3. Survey Types & Questionnaire Scope

5. **Structured Questionnaire & Demographic Tags Integration**:
   - *Context*: User specified: *"both:-as per surveyor choice but app should contain both."*
   - *Questions*:
     - What standard demographic tags must be captured? (e.g., Age bracket [18-25, 26-40, 41-60, 60+], Gender [Female, Male, Non-binary, Prefer not to say], Locality / Ward type [Urban, Semi-Urban, Rural]).
     - When during the flow should structured questions appear?
       - **Recommended flow**: Start → Language & Consent → Consent Receipt → Pre-check → Structured Demographics & Multiple-choice Questions → Audio Interview Recording (optional or mandatory per surveyor choice) → Review & Enqueue.

6. **Assignment Modes (Territory / Household vs. Free-form)**:
   - *Context*: User specified: *"as per admin choice for now admin will assign areas, household or freely."*
   - *Questions*:
     - How should the mobile client receive and display assignments?
     - Should the Home screen show:
       1. "Assigned Tasks" tab listing designated household addresses / GPS targets downloaded from server.
       2. "Free-form Survey" button when allowed by the campaign configuration.

