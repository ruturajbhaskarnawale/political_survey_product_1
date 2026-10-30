import { test } from 'node:test';
import assert from 'node:assert';
import { request, authHeader } from './client.mjs';

test('Characterisation: GET /health returns service health status', async () => {
  const res = await request('GET', '/health');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.status, 'healthy');
  assert.ok(res.data.environment);
});

test('Characterisation: POST /api/v1/auth/login invalid credentials returns 401', async () => {
  const res = await request('POST', '/api/v1/auth/login', {
    body: {
      email: 'nonexistent@example.com',
      password: 'WrongPassword123!',
      tenant_id: 'tenant-alpha'
    }
  });
  assert.strictEqual(res.status, 401);
  assert.ok(res.data.detail);
});

test('Characterisation: Role Guard - Surveyor cannot create campaigns (403 Forbidden)', async () => {
  const surveyorHeaders = authHeader('user-surveyor-a', 'tenant-alpha', 'surveyor', 'surveyor@alpha.com');
  const res = await request('POST', '/api/v1/campaigns', {
    headers: surveyorHeaders,
    body: {
      campaign_id: 'camp-forbidden-test',
      name: 'Forbidden Campaign'
    }
  });
  assert.strictEqual(res.status, 403);
});

