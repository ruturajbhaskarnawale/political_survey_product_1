from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

class TranscriptSegment(BaseModel):
    start_ms: int
    end_ms: int
    text: str

class TranscriptionResult(BaseModel):
    language: str
    original_text: str
    translated_text: Optional[str] = None
    segments: List[TranscriptSegment]
    model_name: str
    model_version: str

class ClassifiedSegment(BaseModel):
    relevance: str = Field(..., description="'relevant', 'off_topic', 'uncertain'")
    sentiment: str = Field(..., description="'positive', 'neutral', 'negative'")
    topic: str = Field(..., description="Civic issue category from campaign taxonomy")
    evidence_text: str = Field(..., description="Verbatim quote from transcript; must be exact substring")
    start_ms: int
    end_ms: int
    confidence: float
    model_version: str
    prompt_version: str
    is_fallback: bool = False

class ClassificationResult(BaseModel):
    survey_id: str
    classifications: List[ClassifiedSegment]

class SpeechProvider(ABC):
    @abstractmethod
    async def transcribe(self, audio_bytes: bytes, language: Optional[str] = None) -> TranscriptionResult:
        """Transcribe speech to original language with segment timestamps."""
        pass

class ClassifierProvider(ABC):
    @abstractmethod
    async def classify_segments(
        self,
        transcript: TranscriptionResult,
        campaign_taxonomy: Optional[List[str]] = None
    ) -> List[ClassifiedSegment]:
        """Classify transcript segments with relevance, topic, sentiment, and confidence."""
        pass

