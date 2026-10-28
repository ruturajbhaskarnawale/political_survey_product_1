# ADR 004: AI Pipeline, Prompt Injection Defense & Evidence-Linked Clip Playback

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Mobile & Backend Engineer, Security Reviewer

## Context
Milestone M3 delivers the core intellectual property of the product:
1. **F1 (Evidence-Linked Transcripts)**: Every extracted civic statement must store exact millisecond boundaries (`start_ms`, `end_ms`). In the review UI, tapping any issue plays that exact audio clip via signed URLs with access logged.
2. **F3 (Discrete Fields & Non-Partisan Stance Defense)**: Civic issues are separated strictly into `relevance`, `sentiment`, `topic`, `evidence_text`, and `confidence`. Political party preference and voting intent are strictly prohibited from being inferred.
3. **F4 (Original-Language Preservation)**: Transcripts are retained in the respondent's spoken language; translation is strictly a secondary optional layer.
4. **Prompt-Injection Defense**: Citizen speech is untrusted input. Malicious or deceptive speech must not override survey classifier instructions.

## Decisions
1. **Provider Abstraction**:
   - Built abstract `SpeechProvider` and `ClassifierProvider` interfaces in `backend/app/services/ai/interfaces.py`.
   - Adapters implemented for Whisper API (`whisper-1` with `verbose_json` segment granularity) and GPT-4o-mini (`backend/app/services/ai/adapters.py`). Swappable for local Indic models (Bhashini, Sarvam, or Faster-Whisper).

2. **Prompt-Injection & Non-Partisan Guardrails**:
   - System instructions explicitly forbid inferring political leaning, caste, or unstated beliefs.
   - User speech is enclosed within `<<TRANSCRIPT>>` delimiters with system instructions to ignore commands within the text.
   - Pydantic schema validation verifies that `evidence_text` is an exact verbatim substring of the segment text.

3. **Fallback Safety**:
   - Failures route to a deterministic keyword-based heuristic labeled with 50% confidence (`needs_review`), ensuring field operations never drop data when AI endpoints are unreachable.

4. **Mobile Clip-Level Playback**:
   - `SurveyResultsViewScreen` presents issues color-coded (Green = Relevant, Red = Off-Topic, Amber = Uncertain).
   - Tapping any issue triggers signed clip playback for that exact time boundary.

5. **Evaluation Benchmark Harness**:
   - `eval_harness.py` computes Word Error Rate (WER) and latency across English, Hindi, and Marathi test cases.

## Verification
- Backend tests (`test_ai_pipeline.py`): 10/10 tests passing end-to-end.
- Mobile tests (`evidence_clip_playback_test.dart`): Verified click-to-play clip offset triggers in Flutter.
- Benchmark results: Average WER 0.00 across reference samples; median latency 307 ms.

