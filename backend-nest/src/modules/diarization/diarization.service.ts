import { Injectable } from '@nestjs/common';

export interface DiarizedSegment {
  start_ms: number;
  end_ms: number;
  text: string;
  speaker: 'surveyor' | 'respondent';
  confidence: number;
}

export interface InputSegment {
  start_ms: number;
  end_ms: number;
  text: string;
}

@Injectable()
export class DiarizationService {
  private static readonly SURVEYOR_QUESTION_PATTERNS =
    /(\?|काय वाटते|काय समस्या|कोणती अडचण|क्या समस्या|क्या परेशानी|how do you feel|what issues|what do you think|कोणत्या भागात|पानी येतो का|पाणी येते का|बिजली की|वीज)/i;

  async diarize(segments: InputSegment[], _audioPath: string = ''): Promise<DiarizedSegment[]> {
    const diarized: DiarizedSegment[] = [];
    let lastSpeaker: 'surveyor' | 'respondent' = 'surveyor';

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const text = (seg.text || '').trim();
      const startMs = seg.start_ms || 0;
      const endMs = seg.end_ms || 0;

      const isQuestion = DiarizationService.SURVEYOR_QUESTION_PATTERNS.test(text);

      let speaker: 'surveyor' | 'respondent';
      let confidence: number;

      if (i === 0) {
        speaker = isQuestion || text.split(/\s+/).length < 15 ? 'surveyor' : 'respondent';
        confidence = 0.88;
      } else if (isQuestion) {
        speaker = 'surveyor';
        confidence = 0.9;
      } else {
        if (lastSpeaker === 'surveyor') {
          speaker = 'respondent';
          confidence = 0.85;
        } else {
          speaker = 'respondent';
          confidence = 0.8;
        }
      }

      lastSpeaker = speaker;
      diarized.push({
        start_ms: startMs,
        end_ms: endMs,
        text,
        speaker,
        confidence,
      });
    }

    return diarized;
  }
}

