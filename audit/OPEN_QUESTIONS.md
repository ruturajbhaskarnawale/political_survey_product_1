# Open Questions Before Stage B

Before initiating Stage B development, please provide guidance on the following 10 strategic and technical questions:

1. **Target Buyer Priority**:
   Which buyer is the primary focus for the MVP/pilot?
   - [ ] Field survey research agencies & polling firms (focus on methodology defense, audit trails, and data reliability)
   - [ ] Political consultancies & campaign strategists (focus on rapid issue insights, ward heatmaps, and voter sentiment)
   - [ ] Political party internal war rooms (focus on booth canvassing and volunteer verification)

2. **Language & Dialect Requirements**:
   Which languages must be supported in the initial pilot?
   - English, Hindi, Marathi, Kannada, Telugu, Bengali, Tamil, etc.?
   - Are there proprietary audio recordings with human reference transcripts available for our benchmark test set?

3. **Target Mobile Platforms**:
   Which platforms must ship first?
   - [ ] Android only (field-hardened for budget devices)
   - [ ] Android and iOS simultaneously
   - Note: The host currently has Android SDK 36.0.0 and Windows/Web Flutter tools installed.

4. **Backend Infrastructure & Hosting**:
   Where will the backend and data storage be hosted?
   - [ ] Self-hosted cloud in India region (e.g. AWS Mumbai `ap-south-1` / GCP Mumbai) to simplify DPDP data residency
   - [ ] Managed serverless / container service (e.g., Cloud Run, ECS)
   - [ ] Local containerized setup (Docker Compose) for demo/evaluation

5. **AI Speech & LLM Providers**:
   Which transcription and language model providers are acceptable given data privacy and cost targets?
   - [ ] OpenAI APIs (Whisper + GPT-4o-mini)
   - [ ] Self-hosted open-source models (e.g. Faster-Whisper + open LLMs on Indian cloud GPUs)
   - [ ] Indic-specialized speech APIs (e.g., Bhashini, Sarvam AI, AI4Bharat)
   - Are there strict data-residency constraints barring third-party US cloud APIs?

6. **DPDP Compliance & Responsible Governance**:
   Who is the designated Data Protection Officer (DPO) or responsible contact person whose details will be presented in the mobile consent notice?

7. **Data Retention Timelines**:
   What are the default retention windows desired per campaign?
   - Audio retention: (e.g., 30 days, 90 days, or immediately post-review)?
   - Transcript & metadata retention: (e.g., 180 days, 1 year, or indefinite)?

8. **Respondent Identifiability**:
   Does the survey methodology require collecting respondent personal identity (e.g., voter name, mobile number, house address), or should survey records remain strictly pseudonymous/anonymous with demographic tags only?

9. **Web Dashboard vs. Mobile Oversight for MVP**:
   Is an administrative web dashboard required in the MVP, or are mobile-based supervisor review screens and CSV/Excel/ODK exports sufficient?

10. **Pilot Scope & Timing**:
    What is the planned target date and scale for the initial pilot deployment (e.g., a 100-respondent pilot in a single district)?

