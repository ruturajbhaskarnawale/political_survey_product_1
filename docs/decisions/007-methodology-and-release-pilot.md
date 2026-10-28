# ADR 007: Survey Methodology, Statistical Weighting & Publication Guardrails

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Mobile & Backend Engineer, Security Reviewer

## Context
Milestone M6 completes the production requirements defined in the research baseline:
1. **F13 (Measured Accuracy & Latency Benchmarks)**: Dashboard surfacing measured Word Error Rate across English, Hindi, and Marathi, classification precision/recall, and latency percentiles.
2. **F14 (Campaign Vernacular Glossary & Code-Switching)**: Ingestion and retrieval of campaign-specific terminology (e.g. state welfare scheme names like "Ladki Bahin", local political jargon).
3. **F15 (Editable Versioned Issue Taxonomy)**: Dynamic management and versioning of civic issue categories (e.g. Roads, Water Supply, Electricity, Healthcare).
4. **F16 (Sampling Quotas & Post-Stratification Weighting)**: Target quota tracking across polling booths/wards, calculation of sampling weights $w_i = \text{Target Proportion} / \text{Achieved Proportion}$, margin of error computation at 95% confidence with finite population correction, and automated under-sampled quota warnings.
5. **F17 (Publication Guardrails / Silent Period Blackout)**: Enforces statutory election blackout windows under Section 126 of India's Representation of the People Act 1951, failing closed with HTTP 403 Forbidden on any export attempt during prohibited hours.
6. **F18 (Multi-Format Exports with Hash Manifest)**: Downloadable survey exports in CSV, JSON, and ODK/KoboToolbox schemas with verifiable `X-Export-SHA256` headers and immutable access logging.

## Decisions
1. **Methodology API Routes (`methodology_routes.py`)**:
   - `GET /api/v1/methodology/accuracy-metrics`: Exposes WER, precision, recall, and latency percentiles.
   - `POST/GET /api/v1/methodology/campaigns/{id}/glossary`: Manages vernacular glossary terms.
   - `POST/GET /api/v1/methodology/campaigns/{id}/taxonomy`: Manages campaign-specific civic issue taxonomies.
   - `POST /api/v1/methodology/campaigns/{id}/quotas` & `GET /sampling-analysis`: Calculates post-stratification weights, margin of error, and under-sampled quota alerts.
   - `POST /api/v1/methodology/campaigns/{id}/blackout`: Configures election silent periods.
   - `GET /api/v1/methodology/campaigns/{id}/export`: Formats CSV/JSON/ODK payloads, checks blackout guardrails, and records access logs.

2. **Compliance & Defensive Hardening**:
   - If an export is attempted during an active blackout period, the API fails closed immediately with HTTP 403 Forbidden.
   - Export payloads produce an immutable SHA-256 manifest recorded in `AccessLog`.

## Verification
- Backend tests (`test_methodology_and_governance.py`):
  - Accuracy metrics retrieval verified (F13).
  - Glossary update and retrieval verified (F14).
  - Taxonomy versioning verified (F15).
  - Quota analysis, weights, and MoE calculation verified (F16).
  - Silent period blackout export rejection (403) verified (F17).
  - CSV, JSON, and ODK exports with matching SHA-256 headers verified (F18).
- Full backend suite: 24/24 tests passing.
- Mobile suite: 8/8 tests passing, 0 analyzer issues.

