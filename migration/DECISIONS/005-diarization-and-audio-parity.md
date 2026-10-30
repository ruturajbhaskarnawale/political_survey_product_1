# ADR 005: Diarization Algorithm Porting Strategy (Option A vs. Option B)

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Backend Engineer, AI/ML Architect

## Context
The system identifies speaker turns between the surveyor/interviewer and the citizen respondent using `RuleAndAcousticDiarizer` in `backend/app/services/ai/diarization.py`. We evaluated two approaches:
- **Option A (Port to TypeScript)**: Re-implement the rule-and-energy heuristics natively in TypeScript.
- **Option B (Retain Python Worker)**: Keep a micro-worker in Python dedicated solely to acoustic diarization.

## Analysis & Findings
Inspection of `backend/app/services/ai/diarization.py` reveals that `RuleAndAcousticDiarizer` uses:
1. Segment boundary heuristics based on Whisper transcription pause durations (`start_ms` and `end_ms`).
2. Interrogative keyword detection in multilingual text (e.g. question markers, honorific prefixes, sentence length).
3. Energy threshold heuristics on raw audio frames.
The algorithm is lightweight, deterministic, and does not require heavyweight PyTorch/TensorFlow models or native C++ dependencies like PyAnnote.

## Decision
Adopt **Option A: Pure TypeScript Port (`DiarizationService`)**.
- The algorithm will be ported natively into TypeScript.
- Golden vectors (`migration/golden_vectors/diarization_golden_vector.json`) will be used to enforce identical speaker classification outputs for given input segment lists.

## Consequences
- Eliminates the operational complexity of maintaining a secondary Python sidecar container.
- Zero latency overhead from inter-process serialization.

