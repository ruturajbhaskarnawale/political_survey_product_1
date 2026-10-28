# Legacy Streamlit Prototype

> **WARNING**: Reference only, do not deploy.
> This folder contains the initial single-file proof-of-concept prototype (`app.py`).

### Known Issues & Limitations:
1. **Security**: Do not use in production. Historical versions contained hardcoded credentials which have been revoked and removed. API keys must now be supplied solely via environment variables (`OPENAI_API_KEY`).
2. **Missing Consent**: This prototype captures audio without presenting or logging DPDP-compliant consent notices.
3. **No Offline Queue**: Captures audio directly in memory via Streamlit, offering no offline-first resilience or state persistence.
4. **No Multi-tenancy**: Global state without tenant boundaries.

