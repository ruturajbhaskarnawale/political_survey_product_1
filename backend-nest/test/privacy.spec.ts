import * as fs from 'fs';
import * as path from 'path';
import { PrivacyService } from '../src/modules/privacy/privacy.service';

describe('Privacy Redaction Parity: Golden Vector Suite (F12)', () => {
  const vectorPath = path.resolve(__dirname, '../../migration/golden_vectors/pii_redaction_golden_vector.json');
  const vectors = JSON.parse(fs.readFileSync(vectorPath, 'utf-8'));
  const privacyService = new PrivacyService();

  for (const vec of vectors) {
    it(`must redact PII with 100% exact match for scenario: ${vec.name}`, () => {
      const { redactedText } = privacyService.redactText(vec.input);
      expect(redactedText).toBe(vec.expected_redacted);
    });
  }

  it('must redact segments while preserving timestamps and speaker labels', () => {
    const inputSegments = [
      {
        speaker: 'SPEAKER_00',
        start: 0.0,
        end: 3.5,
        text: 'My phone number is 9876543210',
      },
      {
        speaker: 'SPEAKER_01',
        start: 3.5,
        end: 7.0,
        text: 'Thank you, recorded.',
      },
    ];

    const redacted = privacyService.redactSegments(inputSegments);
    expect(redacted[0].speaker).toBe('SPEAKER_00');
    expect(redacted[0].start).toBe(0.0);
    expect(redacted[0].end).toBe(3.5);
    expect(redacted[0].text).toBe('My phone number is [REDACTED_PHONE]');

    expect(redacted[1].text).toBe('Thank you, recorded.');
  });
});

