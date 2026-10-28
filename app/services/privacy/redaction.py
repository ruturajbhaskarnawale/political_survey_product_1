"""
PII Redaction Pipeline (F12)
Compliance with India's DPDP Act 2023.
Detects and redacts direct personal identifiers in speech transcripts
prior to storage for non-supervisor roles, exports, and analytics.
"""
import re
from typing import List, Dict, Any, Tuple

# Compiled Regex Patterns
PHONE_PATTERN = re.compile(r'(?:\+91[\s\-]?)?[6-9]\d{4}[\s\-]?\d{5}\b')
AADHAAR_PATTERN = re.compile(r'\b[2-9]\d{3}[\s\-]\d{4}[\s\-]\d{4}\b')
VOTER_ID_PATTERN = re.compile(r'\b[A-Z]{3}[0-9]{7}\b')
EMAIL_PATTERN = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b')

# Honorific + Name pattern in English and Devanagari (Hindi/Marathi)
NAME_HONORIFIC_PATTERN = re.compile(
    r'(?P<title>(?:Shri|Smt\.|Mr\.|Mrs\.|Ms\.|Dr\.|श्री(?:\.|\s+)|श्रीमती|नाव|नांव|नाम))\s+(?P<name>[A-Z\u0900-\u097F][a-zA-Z\u0900-\u097F]+(?:\s+[A-Z\u0900-\u097F][a-zA-Z\u0900-\u097F]+)?)',
    re.IGNORECASE
)

class RedactionEngine:
    """
    Applies multi-rule redaction to text and transcripts.
    Preserves survey semantics while replacing personal identifiers with tokens.
    """

    @classmethod
    def redact_text(cls, text: str) -> Tuple[str, List[Dict[str, Any]]]:
        """
        Redacts PII from raw text and returns (redacted_text, redaction_log).
        """
        if not text:
            return text, []

        log: List[Dict[str, Any]] = []
        result = text

        # 1. Phone numbers
        for match in PHONE_PATTERN.finditer(result):
            log.append({"type": "phone", "matched": match.group(0)})
        result = PHONE_PATTERN.sub("[REDACTED_PHONE]", result)

        # 2. Aadhaar numbers
        for match in AADHAAR_PATTERN.finditer(result):
            log.append({"type": "aadhaar", "matched": match.group(0)})
        result = AADHAAR_PATTERN.sub("[REDACTED_AADHAAR]", result)

        # 3. Voter ID / EPIC
        for match in VOTER_ID_PATTERN.finditer(result):
            log.append({"type": "voter_id", "matched": match.group(0)})
        result = VOTER_ID_PATTERN.sub("[REDACTED_VOTER_ID]", result)

        # 4. Email addresses
        for match in EMAIL_PATTERN.finditer(result):
            log.append({"type": "email", "matched": match.group(0)})
        result = EMAIL_PATTERN.sub("[REDACTED_EMAIL]", result)

        # 5. Names following honorific titles
        def _name_replacer(m):
            title = m.group("title")
            name = m.group("name")
            log.append({"type": "name", "matched": name})
            return f"{title} [REDACTED_NAME]"

        result = NAME_HONORIFIC_PATTERN.sub(_name_replacer, result)

        return result, log

    @classmethod
    def redact_segments(cls, segments: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Applies redaction to each segment's text while preserving timestamps and speaker labels.
        """
        redacted_segments = []
        for seg in segments:
            seg_copy = dict(seg)
            redacted_seg_text, _ = cls.redact_text(seg.get("text", ""))
            seg_copy["text"] = redacted_seg_text
            redacted_segments.append(seg_copy)
        return redacted_segments

