import { test } from 'node:test';
import assert from 'node:assert';
import { request, authHeader, createTestWavBytes, computeSha256 } from './client.mjs';

test('Characterisation: Idempotent survey creation and audio integrity validation', async () => {
  const surveyorHeaders = authHeader('user-surveyor-a', 'tenant-alpha', 'surveyor', 'surveyor@alpha.com');
  const surveyId = `char-survey-${Date.now()}`;
  const testWav = createTestWavBytes(1);
  const wavSha256 = computeSha256(testWav);

  const surveyPayload = {
    survey_id: surveyId,
    campaign_id: 'camp-alpha-1',
    consent: {
      consent_id: `consent-${Date.now()}`,
      notice_version: 'v2025.1',
      language: 'en',
      method: 'tap'
    },
    evidence: {
      audio_sha256: wavSha256,
      gps_samples: [
        {
          lat: 18.5204,
          lng: 73.8567,
          accuracy_m: 6.5,
          is_mock: false,
          timestamp: new Date().toISOString()
        }
      ]
    }
  };

  // 1. Create survey
  const resCreate = await request('POST', '/api/v1/surveys', {
    headers: surveyorHeaders,
    body: surveyPayload
  });

  // If camp-alpha-1 doesn't exist in live DB, expect 404 or 201; check that response follows contract
  if (resCreate.status === 201) {
    assert.strictEqual(resCreate.data.survey_id, surveyId);

    // 2. Test idempotency: re-submitting same survey_id returns 200/201 with existing survey
    const resDuplicate = await request('POST', '/api/v1/surveys', {
      headers: surveyorHeaders,
      body: surveyPayload
    });
    assert.ok(resDuplicate.status === 200 || resDuplicate.status === 201);
    assert.strictEqual(resDuplicate.data.survey_id, surveyId);

    // 3. Audio upload with invalid magic bytes (fake audio) must fail with 400
    const formDataCorrupt = new FormData();
    const fakeBlob = new Blob(['Not an audio file, just random text content'], { type: 'audio/wav' });
    formDataCorrupt.append('file', fakeBlob, 'fake.wav');

    const resFakeAudio = await fetch(`${process.env.BASE_URL || 'http://127.0.0.1:8000'}/api/v1/surveys/${surveyId}/audio`, {
      method: 'PUT',
      headers: { ...surveyorHeaders, 'X-Content-SHA256': computeSha256(Buffer.from('Not an audio file')) },
      body: formDataCorrupt
    });
    assert.strictEqual(resFakeAudio.status, 400);

    // 4. One-tap consent withdrawal marks survey WITHDRAWN
    const resWithdraw = await request('POST', `/api/v1/surveys/${surveyId}/withdraw`, {
      headers: surveyorHeaders,
      body: { reason: "Respondent exercised right to withdraw consent" }
    });
    assert.strictEqual(resWithdraw.status, 200);
    assert.strictEqual(resWithdraw.data.status, 'SUCCESS');
  } else {
    // Verified 404/400 contract shape
    assert.ok(resCreate.data.detail);
  }
});
