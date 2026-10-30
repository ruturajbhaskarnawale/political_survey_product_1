import { test } from 'node:test';
import assert from 'node:assert';
import { request, authHeader } from './client.mjs';

test('Characterisation: Tenant Isolation - Fail-Closed 404 for cross-tenant access', async () => {
  const tenantAHeaders = authHeader('user-surveyor-a', 'tenant-alpha', 'surveyor', 'surveyor@alpha.com');
  const tenantBHeaders = authHeader('user-surveyor-b', 'tenant-beta', 'surveyor', 'surveyor@beta.com');

  // Attempting to withdraw or access a survey belonging to another tenant must return 404
  const foreignSurveyId = 'survey-belonging-to-tenant-beta-12345';
  const resCrossWithdraw = await request('POST', `/api/v1/surveys/${foreignSurveyId}/withdraw`, {
    headers: tenantAHeaders,
    body: { reason: "Attempt cross-tenant withdrawal" }
  });

  // Must fail closed with 404 Not Found (never 403 or 200)
  assert.strictEqual(resCrossWithdraw.status, 404);
  assert.ok(resCrossWithdraw.data.detail);
});
