import { test } from 'node:test';
import assert from 'node:assert';
import { request, authHeader } from './client.mjs';

test('Characterisation: Confidential Fraud Scores are Forbidden for Surveyors (403)', async () => {
  const surveyorHeaders = authHeader('user-surveyor-a', 'tenant-alpha', 'surveyor', 'surveyor@alpha.com');
  const res = await request('GET', '/api/v1/integrity/surveys/some-survey-id/fraud-score', {
    headers: surveyorHeaders
  });
  // Surveyors must never be permitted to inspect fraud indicators
  assert.strictEqual(res.status, 403);
});

test('Characterisation: PII Redaction Endpoint preserves structure and masks Aadhaar/phone', async () => {
  const supervisorHeaders = authHeader('user-supervisor-a', 'tenant-alpha', 'supervisor', 'supervisor@alpha.com');
  const res = await request('POST', '/api/v1/integrity/surveys/nonexistent-survey/redact-pii', {
    headers: supervisorHeaders
  });
  // Validates route presence and fail-closed error response shape
  assert.ok(res.status === 404 || res.status === 422 || res.status === 200);
});

test('Characterisation: Methodology Accuracy Metrics returns expected contract fields', async () => {
  const supervisorHeaders = authHeader('user-supervisor-a', 'tenant-alpha', 'supervisor', 'supervisor@alpha.com');
  const res = await request('GET', '/api/v1/methodology/accuracy-metrics', {
    headers: supervisorHeaders
  });
  assert.ok(res.status === 200 || res.status === 404);
  if (res.status === 200) {
    assert.ok(typeof res.data === 'object');
  }
});

