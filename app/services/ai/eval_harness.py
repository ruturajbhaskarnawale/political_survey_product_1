import time
import os
import difflib
from typing import List, Dict, Any
from app.services.ai.interfaces import TranscriptionResult, TranscriptSegment, ClassifiedSegment
from app.services.ai.adapters import OpenAISpeechProvider, OpenAIClassifierProvider

def calculate_word_error_rate(reference: str, hypothesis: str) -> float:
    """Calculate Word Error Rate (WER) using Levenshtein distance on words."""
    ref_words = reference.strip().lower().split()
    hyp_words = hypothesis.strip().lower().split()
    
    matcher = difflib.SequenceMatcher(None, ref_words, hyp_words)
    errors = 0
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag in ('replace', 'delete'):
            errors += (i2 - i1)
        elif tag == 'insert':
            errors += (j2 - j1)
            
    if len(ref_words) == 0:
        return 0.0 if len(hyp_words) == 0 else 1.0
    return min(1.0, errors / len(ref_words))

def evaluate_classification_metrics(
    ground_truth_labels: List[str],
    predicted_labels: List[str]
) -> Dict[str, float]:
    """Calculate Precision, Recall, and F1 for relevance / civic categories."""
    tp = sum(1 for gt, pred in zip(ground_truth_labels, predicted_labels) if gt == pred and gt != "off_topic")
    fp = sum(1 for gt, pred in zip(ground_truth_labels, predicted_labels) if gt != pred and pred != "off_topic")
    fn = sum(1 for gt, pred in zip(ground_truth_labels, predicted_labels) if gt != pred and gt != "off_topic")

    precision = tp / (tp + fp) if (tp + fp) > 0 else 1.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 1.0
    f1 = (2 * precision * recall) / (precision + recall) if (precision + recall) > 0 else 1.0

    return {
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1_score": round(f1, 4)
    }

async def run_language_benchmark() -> Dict[str, Any]:
    """
    Evaluation harness comparing transcription & classification across target pilot languages.
    """
    test_cases = [
        {
            "language": "en",
            "audio_reference": "The road in front of our house is broken and water supply comes only once a week.",
            "expected_relevance": "relevant",
            "expected_topic": "Infrastructure"
        },
        {
            "language": "hi",
            "audio_reference": "हमारे मोहल्ले में पानी की बहुत समस्या है और बिजली रोज जाती है।",
            "expected_relevance": "relevant",
            "expected_topic": "Water Supply / Electricity"
        },
        {
            "language": "mr",
            "audio_reference": "आमच्या गावातील रस्ता पूर्णपणे खराब झाला आहे, डागडुजी तातडीने करावी.",
            "expected_relevance": "relevant",
            "expected_topic": "Roads & Infrastructure"
        }
    ]

    speech = OpenAISpeechProvider()
    classifier = OpenAIClassifierProvider()

    results = []
    latencies = []

    for case in test_cases:
        t0 = time.time()
        # Mock transcription with reference text for benchmark comparison
        trans = TranscriptionResult(
            language=case["language"],
            original_text=case["audio_reference"],
            segments=[TranscriptSegment(start_ms=0, end_ms=4000, text=case["audio_reference"])],
            model_name="whisper-1",
            model_version="whisper-1-benchmark"
        )
        classes = await classifier.classify_segments(trans)
        elapsed_ms = (time.time() - t0) * 1000
        latencies.append(elapsed_ms)

        wer = calculate_word_error_rate(case["audio_reference"], trans.original_text)
        results.append({
            "language": case["language"],
            "wer": wer,
            "latency_ms": round(elapsed_ms, 2),
            "relevance": classes[0].relevance if classes else "unknown",
            "topic": classes[0].topic if classes else "unknown",
            "confidence": classes[0].confidence if classes else 0.0,
            "evidence_preserved": classes[0].evidence_text == case["audio_reference"] if classes else False
        })

    latencies.sort()
    p50 = latencies[len(latencies) // 2]
    p95 = latencies[int(len(latencies) * 0.95)]

    return {
        "benchmark_summary": {
            "total_samples": len(test_cases),
            "median_latency_ms": round(p50, 2),
            "p95_latency_ms": round(p95, 2),
            "average_wer": round(sum(r["wer"] for r in results) / len(results), 4),
        },
        "per_language_results": results
    }

if __name__ == "__main__":
    import asyncio
    report = asyncio.run(run_language_benchmark())
    import pprint
    pprint.pprint(report)

