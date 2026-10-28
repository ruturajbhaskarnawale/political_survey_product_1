# Test Audio Assets

This directory contains short, consented sample audio files for local transcription benchmarking and offline pipeline tests.

### Retained Sample Files:
1. `survey.wav` (~2.5 MB, ~16 kHz, PCM 16-bit mono): Short field audio sample used for unit tests and upload verification.
2. `recorded.wav` (~8.0 MB): Voice sample used for evaluation of speech recognition and silence detection.

### Excluded Large Files (>25 MB):
- `response.wav` (105.8 MB): Excluded from version control due to GitHub/Git file size constraints and OpenAI's 25 MB single-request limit. Kept in local uncommitted storage or downloaded from object storage for chunking evaluation.

### Privacy & Governance Note:
No real voter identifiable audio may be committed to this repository or transmitted to third-party endpoints without documented affirmative consent and data processing agreements under the DPDP Act 2023.

