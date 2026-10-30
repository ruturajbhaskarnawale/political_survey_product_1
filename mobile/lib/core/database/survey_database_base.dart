import 'dart:async';

import '../../features/queue/queue_models.dart';
import '../../features/evidence/domain/evidence_access_log.dart';
import '../../features/review/domain/audit_event.dart';

abstract class SurveyDatabase {
  Future<void> insertOrUpdate(SurveyQueueItem item);
  Future<SurveyQueueItem?> getSurvey(String surveyId);
  Future<List<SurveyQueueItem>> getPendingUploads();
  Future<List<SurveyQueueItem>> getAllSurveys();
  Future<void> updateState(
    String surveyId,
    QueueState newState, {
    String? error,
  });
  Future<void> deleteSurvey(String surveyId);

  // Evidence Access & Audit Logging (Phase 4 / F1, F3, F7)
  Future<void> recordAccessLog(EvidenceAccessLog log);
  Future<List<EvidenceAccessLog>> getAccessLogs(String surveyId);
  Future<List<EvidenceAccessLog>> getUnsyncedAccessLogs();
  Future<void> markAccessLogsSynced(List<String> logIds);

  Future<void> recordAuditEvent(AuditEvent event);
  Future<List<AuditEvent>> getAuditEvents({String? targetId});
  Future<List<AuditEvent>> getUnsyncedAuditEvents();
  Future<void> markAuditEventsSynced(List<String> eventIds);
  void close();
}

class InMemorySurveyDatabase implements SurveyDatabase {
  final Map<String, SurveyQueueItem> _items = {};
  final List<EvidenceAccessLog> _accessLogs = [];
  final Set<String> _syncedAccessLogIds = {};
  final List<AuditEvent> _auditEvents = [];
  final Set<String> _syncedAuditEventIds = {};
  final _streamController = StreamController<List<SurveyQueueItem>>.broadcast();

  Stream<List<SurveyQueueItem>> watchAll() => _streamController.stream;

  @override
  Future<void> insertOrUpdate(SurveyQueueItem item) async {
    _items[item.surveyId] = item;
    _notify();
  }

  @override
  Future<SurveyQueueItem?> getSurvey(String surveyId) async {
    return _items[surveyId];
  }

  @override
  Future<List<SurveyQueueItem>> getPendingUploads() async {
    return _items.values
        .where(
          (s) =>
              s.state == QueueState.queued ||
              s.state == QueueState.failedRetryable,
        )
        .toList();
  }

  @override
  Future<List<SurveyQueueItem>> getAllSurveys() async {
    return _items.values.toList();
  }

  @override
  Future<void> updateState(
    String surveyId,
    QueueState newState, {
    String? error,
  }) async {
    final item = _items[surveyId];
    if (item != null) {
      if (!QueueStateMachine.canTransition(item.state, newState)) {
        throw StateError(
          'Invalid state transition from ${item.state} to $newState',
        );
      }
      _items[surveyId] = item.copyWith(
        state: newState,
        lastError: error,
        updatedAt: DateTime.now(),
      );
      _notify();
    }
  }

  @override
  Future<void> deleteSurvey(String surveyId) async {
    _items.remove(surveyId);
    _notify();
  }

  @override
  Future<void> recordAccessLog(EvidenceAccessLog log) async {
    _accessLogs.add(log);
  }

  @override
  Future<List<EvidenceAccessLog>> getAccessLogs(String surveyId) async {
    return _accessLogs.where((l) => l.surveyId == surveyId).toList()
      ..sort((a, b) => b.accessedAt.compareTo(a.accessedAt));
  }

  @override
  Future<List<EvidenceAccessLog>> getUnsyncedAccessLogs() async {
    return _accessLogs
        .where((l) => !_syncedAccessLogIds.contains(l.logId))
        .toList();
  }

  @override
  Future<void> markAccessLogsSynced(List<String> logIds) async {
    _syncedAccessLogIds.addAll(logIds);
  }

  @override
  Future<void> recordAuditEvent(AuditEvent event) async {
    _auditEvents.add(event);
  }

  @override
  Future<List<AuditEvent>> getAuditEvents({String? targetId}) async {
    final list = targetId != null
        ? _auditEvents.where((e) => e.targetId == targetId).toList()
        : List<AuditEvent>.from(_auditEvents);
    list.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return list;
  }

  @override
  Future<List<AuditEvent>> getUnsyncedAuditEvents() async {
    return _auditEvents
        .where((e) => !_syncedAuditEventIds.contains(e.eventId))
        .toList();
  }

  @override
  Future<void> markAuditEventsSynced(List<String> eventIds) async {
    _syncedAuditEventIds.addAll(eventIds);
  }

  void _notify() {
    _streamController.add(_items.values.toList());
  }

  @override
  void close() {
    _streamController.close();
  }
}
