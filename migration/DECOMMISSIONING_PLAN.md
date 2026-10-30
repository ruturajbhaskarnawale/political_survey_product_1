# Decommissioning and Preservation Plan: Python Backend

## 1. Compliance with Ground Rules
Per Ground Rule 8:
> **"Preserve history. Never delete the Python code. Tag it before any change near it."**

The Python backend in `backend/` represents the verified baseline and historical reference for the AI Political Field Survey Engine. Under no circumstances will the `backend/` directory be deleted or wiped.

---

## 2. Git Tagging and History Preservation Protocol

### 2.1 Pinned Historical Tag
Prior to decommissioning the legacy runtime service, create an annotated Git tag capturing the exact state of the Python system at cutover:
```bash
git tag -a legacy-python-v1.0.0-cutover -m "Final production state of FastAPI Python backend prior to NestJS cutover. All characterisation tests passing."
git push origin legacy-python-v1.0.0-cutover
```

### 2.2 Freeze and Read-Only Flagging
1. Add `backend/DEPRECATED_DO_NOT_MODIFY.md` explaining that the active production backend is now `backend-nest/`.
2. Disable any CI pipelines that trigger deployment of `backend/` while leaving existing automated characterisation and unit tests executable for historical regression comparison.

---

## 3. Infrastructure Decommissioning Sequence

1. **24-Hour Soak Period**: Keep the `field_survey_python_legacy` container running in hot-standby mode for 24 hours post-cutover.
2. **Graceful Container Shutdown**:
   ```powershell
   docker stop field_survey_python_legacy
   ```
3. **Resource Reclamation**: After a 7-day observation window without any rollbacks or incidents:
   - Remove the `field_survey_python_legacy` service from `docker-compose.yml`.
   - Update `nginx.conf` to direct 100% of traffic straight to `backend-nest`.
   - Python code remains safely committed and tracked in version control in `backend/`.

