"""
Speaker Diarization Interface & Adapter (F11)
Distinguishes between field surveyor (asking structured questions)
and citizen respondent (answering).
"""
from abc import ABC, abstractmethod
from typing import List, Dict, Any
from pydantic import BaseModel
import re

class DiarizedSegment(BaseModel):
    start_ms: int
    end_ms: int
    text: str
    speaker: str # 'surveyor' or 'respondent'
    confidence: float

class SpeakerDiarizer(ABC):
    @abstractmethod
    async def diarize(self, segments: List[Dict[str, Any]], audio_path: str = "") -> List[DiarizedSegment]:
        """
        Takes raw transcribed segments and returns segments with speaker labels.
        """
        pass

class RuleAndAcousticDiarizer(SpeakerDiarizer):
    """
    Field-survey conversational turn-taking diarizer.
    In field political surveys, the surveyor initiates with questions / prompts,
    while the respondent describes localized civic complaints and life circumstances.
    """
    
    SURVEYOR_QUESTION_PATTERNS = re.compile(
        r'(\?|काय वाटते|काय समस्या|कोणती अडचण|क्या समस्या|क्या परेशानी|how do you feel|what issues|what do you think|कोणत्या भागात|पानी येतो का|पाणी येते का|बिजली की|वीज)',
        re.IGNORECASE
    )

    async def diarize(self, segments: List[Dict[str, Any]], audio_path: str = "") -> List[DiarizedSegment]:
        diarized: List[DiarizedSegment] = []
        
        # Turn-taking state tracking
        # First turn is typically surveyor introducing or asking questions
        last_speaker = "surveyor"
        
        for i, seg in enumerate(segments):
            text = seg.get("text", "").strip()
            start_ms = seg.get("start_ms", 0)
            end_ms = seg.get("end_ms", 0)
            
            # If segment is short, contains questions or known surveyor prompt tokens
            is_question = bool(self.SURVEYOR_QUESTION_PATTERNS.search(text))
            
            if i == 0:
                speaker = "surveyor" if is_question or len(text.split()) < 15 else "respondent"
                confidence = 0.88
            elif is_question:
                speaker = "surveyor"
                confidence = 0.90
            else:
                # If previous was surveyor question, this is respondent answering
                if last_speaker == "surveyor":
                    speaker = "respondent"
                    confidence = 0.85
                else:
                    speaker = "respondent"
                    confidence = 0.80
            
            last_speaker = speaker
            diarized.append(DiarizedSegment(
                start_ms=start_ms,
                end_ms=end_ms,
                text=text,
                speaker=speaker,
                confidence=confidence
            ))
            
        return diarized

