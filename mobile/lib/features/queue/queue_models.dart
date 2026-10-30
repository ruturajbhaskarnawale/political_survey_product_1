enum QueueState {
  draft,
  recorded,
  queued,
  uploading,
  uploaded,
  processing,
  processed,
  failedRetryable,
  failedNeedsAttention,
  withdrawn,
  purged,
}

extension QueueStateExtension on QueueState {
  String get name => toString().split('.').last.toUpperCase();

  static QueueState fromString(String val) {
    return QueueState.values.firstWhere(
      (e) => e.name.toUpperCase() == val.toUpperCase(),
      orElse: () => QueueState.draft,
    );
  }
}

class SurveyQueueItem {
  final String surveyId; // Client-generated UUID (Idempotency key)
  final String campaignId;
  final String tenantId;
  final String surveyorId;
  final QueueState state;
  final String localAudioPath;
  final String audioSha256;
  final int fileSizeBytes;
  final String consentId;
  final String consentLanguage;
  final String consentNoticeVersion;
  final String consentMethod;
  final DateTime consentGrantedAt;
  final String gpsSamplesJson;
  final int retryCount;
  final String? lastError;
  final DateTime createdAt;
  final DateTime updatedAt;

  const SurveyQueueItem({
    required this.surveyId,
    required this.campaignId,
    required this.tenantId,
    required this.surveyorId,
    required this.state,
    required this.localAudioPath,
    required this.audioSha256,
    required this.fileSizeBytes,
    required this.consentId,
    required this.consentLanguage,
    required this.consentNoticeVersion,
    required this.consentMethod,
    required this.consentGrantedAt,
    required this.gpsSamplesJson,
    this.retryCount = 0,
    this.lastError,
    required this.createdAt,
    required this.updatedAt,
  });

  SurveyQueueItem copyWith({
    QueueState? state,
    int? retryCount,
    String? lastError,
    DateTime? updatedAt,
  }) {
    return SurveyQueueItem(
      surveyId: surveyId,
      campaignId: campaignId,
      tenantId: tenantId,
      surveyorId: surveyorId,
      state: state ?? this.state,
      localAudioPath: localAudioPath,
      audioSha256: audioSha256,
      fileSizeBytes: fileSizeBytes,
      consentId: consentId,
      consentLanguage: consentLanguage,
      consentNoticeVersion: consentNoticeVersion,
      consentMethod: consentMethod,
      consentGrantedAt: consentGrantedAt,
      gpsSamplesJson: gpsSamplesJson,
      retryCount: retryCount ?? this.retryCount,
      lastError: lastError ?? this.lastError,
      createdAt: createdAt,
      updatedAt: updatedAt ?? DateTime.now(),
    );
  }
}

class QueueStateMachine {
  /// Strict state transition validation for offline surveys
  static bool canTransition(QueueState from, QueueState to) {
    if (to == QueueState.withdrawn || to == QueueState.purged) {
      return true; // Any state can be withdrawn/purged per DPDP Act rights
    }

    switch (from) {
      case QueueState.draft:
        return to == QueueState.recorded;
      case QueueState.recorded:
        return to == QueueState.queued;
      case QueueState.queued:
        return to == QueueState.uploading || to == QueueState.failedRetryable;
      case QueueState.uploading:
        return to == QueueState.uploaded || to == QueueState.failedRetryable;
      case QueueState.uploaded:
        return to == QueueState.processing || to == QueueState.failedRetryable;
      case QueueState.processing:
        return to == QueueState.processed ||
            to == QueueState.failedNeedsAttention;
      case QueueState.failedRetryable:
        return to == QueueState.queued || to == QueueState.failedNeedsAttention;
      case QueueState.failedNeedsAttention:
        return to == QueueState.queued;
      case QueueState.processed:
      case QueueState.withdrawn:
      case QueueState.purged:
        return false;
    }
  }
}
