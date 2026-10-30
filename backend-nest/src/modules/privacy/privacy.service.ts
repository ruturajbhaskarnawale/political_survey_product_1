import { Injectable } from '@nestjs/common';

export interface RedactionMatch {
  type: 'phone' | 'aadhaar' | 'voter_id' | 'email' | 'name';
  matched: string;
}

export interface RedactionResult {
  redactedText: string;
  log: RedactionMatch[];
}

export interface TranscriptSegment {
  speaker?: string;
  start?: number;
  end?: number;
  start_ms?: number;
  end_ms?: number;
  text: string;
  [key: string]: any;
}

@Injectable()
export class PrivacyService {
  private static readonly PHONE_PATTERN = /(?:\+91[\s\-]?)?[6-9]\d{4}[\s\-]?\d{5}\b/g;
  private static readonly AADHAAR_PATTERN = /\b[2-9]\d{3}[\s\-]\d{4}[\s\-]\d{4}\b/g;
  private static readonly VOTER_ID_PATTERN = /\b[A-Z]{3}[0-9]{7}\b/g;
  private static readonly EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g;
  private static readonly NAME_HONORIFIC_PATTERN =
    /(?<title>(?:Shri|Smt\.|Mr\.|Mrs\.|Ms\.|Dr\.|श्री(?:\.|\s+)|श्रीमती|नाव|नांव|नाम))\s+(?<name>[A-Z\u0900-\u097F][a-zA-Z\u0900-\u097F]+(?:\s+[A-Z\u0900-\u097F][a-zA-Z\u0900-\u097F]+)?)/gi;

  redactText(text: string): RedactionResult {
    if (!text) {
      return { redactedText: text, log: [] };
    }

    const log: RedactionMatch[] = [];
    let result = text;

    // 1. Phone numbers
    const phoneMatches = [...result.matchAll(PrivacyService.PHONE_PATTERN)];
    for (const m of phoneMatches) {
      log.push({ type: 'phone', matched: m[0] });
    }
    result = result.replace(PrivacyService.PHONE_PATTERN, '[REDACTED_PHONE]');

    // 2. Aadhaar numbers
    const aadhaarMatches = [...result.matchAll(PrivacyService.AADHAAR_PATTERN)];
    for (const m of aadhaarMatches) {
      log.push({ type: 'aadhaar', matched: m[0] });
    }
    result = result.replace(PrivacyService.AADHAAR_PATTERN, '[REDACTED_AADHAAR]');

    // 3. Voter ID / EPIC
    const voterMatches = [...result.matchAll(PrivacyService.VOTER_ID_PATTERN)];
    for (const m of voterMatches) {
      log.push({ type: 'voter_id', matched: m[0] });
    }
    result = result.replace(PrivacyService.VOTER_ID_PATTERN, '[REDACTED_VOTER_ID]');

    // 4. Email addresses
    const emailMatches = [...result.matchAll(PrivacyService.EMAIL_PATTERN)];
    for (const m of emailMatches) {
      log.push({ type: 'email', matched: m[0] });
    }
    result = result.replace(PrivacyService.EMAIL_PATTERN, '[REDACTED_EMAIL]');

    // 5. Names following honorific titles
    result = result.replace(PrivacyService.NAME_HONORIFIC_PATTERN, (_match, ...args) => {
      const groups = args[args.length - 1];
      log.push({ type: 'name', matched: groups.name });
      return `${groups.title} [REDACTED_NAME]`;
    });

    return { redactedText: result, log };
  }

  redactSegments(segments: TranscriptSegment[]): TranscriptSegment[] {
    return segments.map((seg) => {
      const { redactedText } = this.redactText(seg.text || '');
      return {
        ...seg,
        text: redactedText,
      };
    });
  }
}
