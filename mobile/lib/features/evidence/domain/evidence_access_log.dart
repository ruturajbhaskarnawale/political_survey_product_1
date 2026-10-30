class EvidenceAccessLog {
  final String logId;
  final String surveyId;
  final String classificationId;
  final String userId;
  final int startMs;
  final int endMs;
  final String accessType; // e.g. 'clip_playback', 'transcript_read'
  final DateTime accessedAt;

  const EvidenceAccessLog({
    required this.logId,
    required this.surveyId,
    required this.classificationId,
    required this.userId,
    required this.startMs,
    required this.endMs,
    required this.accessType,
    required this.accessedAt,
  });
}
