import * as fs from 'fs';
import * as path from 'path';
import { DiarizationService } from '../src/modules/diarization/diarization.service';

describe('Diarization Parity: Golden Vector Suite (F11)', () => {
  const vectorPath = path.resolve(__dirname, '../../migration/golden_vectors/diarization_golden_vector.json');
  const vector = JSON.parse(fs.readFileSync(vectorPath, 'utf-8'));
  const diarizationService = new DiarizationService();

  it('must label conversational turns exactly as Python RuleAndAcousticDiarizer', async () => {
    const result = await diarizationService.diarize(vector.input);

    expect(result.length).toBe(vector.output.length);
    for (let i = 0; i < result.length; i++) {
      expect(result[i].speaker).toBe(vector.output[i].speaker);
      expect(result[i].start_ms).toBe(vector.output[i].start_ms);
      expect(result[i].end_ms).toBe(vector.output[i].end_ms);
      expect(result[i].text).toBe(vector.output[i].text);
    }
  });
});

