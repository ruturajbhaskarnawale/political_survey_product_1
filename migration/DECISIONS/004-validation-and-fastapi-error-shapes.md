# ADR 004: Validation Strategy and FastAPI Error Shape Parity

- **Status**: Accepted
- **Date**: 2026-10-29
- **Deciders**: Senior Backend Engineer, API Contract Architect

## Context
The Flutter mobile application and Angular admin portal expect specific error responses when payload validation fails or HTTP exceptions occur. FastAPI returns validation errors in a structured format:
```json
{
  "detail": [
    {
      "loc": ["body", "email"],
      "msg": "value is not a valid email address",
      "type": "value_error"
    }
  ]
}
```
If NestJS returns standard default errors (`{"statusCode": 400, "message": [...]}`), mobile client error parsing could break.

## Decision
1. **Validation Engine**: `class-validator` + `class-transformer` configured globally via a custom `FastApiValidationPipe`.
2. **Global Exception Filter**: Implement `FastApiErrorFilter` (`@Catch()`) that formats all validation and HTTP exceptions to match FastAPI:
   - Status 422 for validation failures with the exact `{"detail": [{"loc": [...], "msg": "...", "type": "..."}]}` shape.
   - Status 401/403/404/500 with standard `{"detail": "Error message string"}` format matching `raise HTTPException(status_code=..., detail=...)`.

## Consequences
- Guaranteed zero breaking changes for existing mobile and admin web consumers.
- Complete API error-shape parity verified by the characterisation test suite.

