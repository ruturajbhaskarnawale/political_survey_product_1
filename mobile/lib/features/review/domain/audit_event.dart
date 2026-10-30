class AuditEvent {
  final String eventId;
  final String
  eventType; // e.g. 'classification_corrected', 'consent_withdrawn'
  final String actorId;
  final String targetId;
  final String fieldName;
  final String? oldValue;
  final String newValue;
  final String reason;
  final DateTime createdAt;

  const AuditEvent({
    required this.eventId,
    required this.eventType,
    required this.actorId,
    required this.targetId,
    required this.fieldName,
    this.oldValue,
    required this.newValue,
    required this.reason,
    required this.createdAt,
  });
}
