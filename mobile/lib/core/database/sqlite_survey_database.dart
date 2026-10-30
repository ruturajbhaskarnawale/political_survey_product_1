import 'dart:async';

import 'package:sqlite3/sqlite3.dart' as sqlite;

import '../../features/queue/queue_models.dart';
import '../../features/evidence/domain/evidence_access_log.dart';
import '../../features/review/domain/audit_event.dart';
import 'survey_database_base.dart';

class SqliteSurveyDatabase implements SurveyDatabase {
  final sqlite.Database _db;

  SqliteSurveyDatabase(this._db) {
    _initSchema();
  }

  factory SqliteSurveyDatabase.inMemory() {
    return SqliteSurveyDatabase(sqlite.sqlite3.openInMemory());
  }

  factory SqliteSurveyDatabase.openFile(String path) {
    return SqliteSurveyDatabase(sqlite.sqlite3.open(path));
  }

  void _initSchema() {
    _db.execute('''
      CREATE TABLE IF NOT EXISTS survey_queue (
        survey_id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL,
        tenant_id TEXT NOT NULL,
        surveyor_id TEXT NOT NULL,
        state TEXT NOT NULL,
        local_audio_path TEXT NOT NULL,
        audio_sha256 TEXT NOT NULL,
        file_size_bytes INTEGER NOT NULL,
        consent_id TEXT NOT NULL,
        consent_language TEXT NOT NULL,
        consent_notice_version TEXT NOT NULL,
        consent_method TEXT NOT NULL,
        consent_granted_at TEXT NOT NULL,
        gps_samples_json TEXT NOT NULL,
        retry_count INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
    ''');

    _db.execute('''
      CREATE TABLE IF NOT EXISTS evidence_access_logs (
        log_id TEXT PRIMARY KEY,
        survey_id TEXT NOT NULL,
        classification_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        start_ms INTEGER NOT NULL,
        end_ms INTEGER NOT NULL,
        access_type TEXT NOT NULL,
        accessed_at TEXT NOT NULL,
        is_synced INTEGER NOT NULL DEFAULT 0
      );
    ''');

    _db.execute('''
      CREATE TABLE IF NOT EXISTS audit_events (
        event_id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        actor_id TEXT NOT NULL,
        target_id TEXT NOT NULL,
        field_name TEXT NOT NULL,
        old_value TEXT,
        new_value TEXT NOT NULL,
        reason TEXT NOT NULL,
        created_at TEXT NOT NULL,
        is_synced INTEGER NOT NULL DEFAULT 0
      );
    ''');

    // Safe migration if tables pre-existed without is_synced
    try {
      _db.execute('ALTER TABLE evidence_access_logs ADD COLUMN is_synced INTEGER NOT NULL DEFAULT 0;');
    } catch (_) {}
    try {
      _db.execute('ALTER TABLE audit_events ADD COLUMN is_synced INTEGER NOT NULL DEFAULT 0;');
    } catch (_) {}
  }

  @override
  Future<void> insertOrUpdate(SurveyQueueItem item) async {
    _db.execute(
      '''
      INSERT INTO survey_queue (
        survey_id, campaign_id, tenant_id, surveyor_id, state,
        local_audio_path, audio_sha256, file_size_bytes,
        consent_id, consent_language, consent_notice_version, consent_method, consent_granted_at,
        gps_samples_json, retry_count, last_error, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(survey_id) DO UPDATE SET
        state = excluded.state,
        retry_count = excluded.retry_count,
        last_error = excluded.last_error,
        updated_at = excluded.updated_at;
    ''',
      [
        item.surveyId,
        item.campaignId,
        item.tenantId,
        item.surveyorId,
        item.state.name,
        item.localAudioPath,
        item.audioSha256,
        item.fileSizeBytes,
        item.consentId,
        item.consentLanguage,
        item.consentNoticeVersion,
        item.consentMethod,
        item.consentGrantedAt.toIso8601String(),
        item.gpsSamplesJson,
        item.retryCount,
        item.lastError,
        item.createdAt.toIso8601String(),
        item.updatedAt.toIso8601String(),
      ],
    );
  }

  @override
  Future<SurveyQueueItem?> getSurvey(String surveyId) async {
    final results = _db.select(
      'SELECT * FROM survey_queue WHERE survey_id = ?',
      [surveyId],
    );
    if (results.isEmpty) return null;
    return _rowToItem(results.first);
  }

  @override
  Future<List<SurveyQueueItem>> getPendingUploads() async {
    final results = _db.select(
      "SELECT * FROM survey_queue WHERE UPPER(state) IN ('QUEUED', 'FAILEDRETRYABLE') ORDER BY created_at ASC",
    );
    return results.map(_rowToItem).toList();
  }

  @override
  Future<List<SurveyQueueItem>> getAllSurveys() async {
    final results = _db.select(
      'SELECT * FROM survey_queue ORDER BY created_at DESC',
    );
    return results.map(_rowToItem).toList();
  }

  @override
  Future<void> updateState(
    String surveyId,
    QueueState newState, {
    String? error,
  }) async {
    final existing = await getSurvey(surveyId);
    if (existing != null) {
      if (!QueueStateMachine.canTransition(existing.state, newState)) {
        throw StateError(
          'Invalid state transition from ${existing.state} to $newState',
        );
      }
      final now = DateTime.now().toIso8601String();
      _db.execute(
        'UPDATE survey_queue SET state = ?, last_error = ?, updated_at = ? WHERE survey_id = ?',
        [newState.name, error, now, surveyId],
      );
    }
  }

  @override
  Future<void> deleteSurvey(String surveyId) async {
    _db.execute('DELETE FROM survey_queue WHERE survey_id = ?', [surveyId]);
  }

  @override
  Future<void> recordAccessLog(EvidenceAccessLog log) async {
    _db.execute(
      '''
      INSERT INTO evidence_access_logs (
        log_id, survey_id, classification_id, user_id, start_ms, end_ms, access_type, accessed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''',
      [
        log.logId,
        log.surveyId,
        log.classificationId,
        log.userId,
        log.startMs,
        log.endMs,
        log.accessType,
        log.accessedAt.toIso8601String(),
      ],
    );
  }

  @override
  Future<List<EvidenceAccessLog>> getAccessLogs(String surveyId) async {
    final results = _db.select(
      'SELECT * FROM evidence_access_logs WHERE survey_id = ? ORDER BY accessed_at DESC',
      [surveyId],
    );
    return results
        .map(
          (row) => EvidenceAccessLog(
            logId: row['log_id'] as String,
            surveyId: row['survey_id'] as String,
            classificationId: row['classification_id'] as String,
            userId: row['user_id'] as String,
            startMs: row['start_ms'] as int,
            endMs: row['end_ms'] as int,
            accessType: row['access_type'] as String,
            accessedAt: DateTime.parse(row['accessed_at'] as String),
          ),
        )
        .toList();
  }

  @override
  Future<List<EvidenceAccessLog>> getUnsyncedAccessLogs() async {
    final results = _db.select(
      'SELECT * FROM evidence_access_logs WHERE is_synced = 0 ORDER BY accessed_at ASC',
    );
    return results
        .map(
          (row) => EvidenceAccessLog(
            logId: row['log_id'] as String,
            surveyId: row['survey_id'] as String,
            classificationId: row['classification_id'] as String,
            userId: row['user_id'] as String,
            startMs: row['start_ms'] as int,
            endMs: row['end_ms'] as int,
            accessType: row['access_type'] as String,
            accessedAt: DateTime.parse(row['accessed_at'] as String),
          ),
        )
        .toList();
  }

  @override
  Future<void> markAccessLogsSynced(List<String> logIds) async {
    if (logIds.isEmpty) return;
    final placeholders = List.filled(logIds.length, '?').join(',');
    _db.execute(
      'UPDATE evidence_access_logs SET is_synced = 1 WHERE log_id IN ($placeholders)',
      logIds,
    );
  }

  @override
  Future<void> recordAuditEvent(AuditEvent event) async {
    _db.execute(
      '''
      INSERT INTO audit_events (
        event_id, event_type, actor_id, target_id, field_name, old_value, new_value, reason, created_at, is_synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    ''',
      [
        event.eventId,
        event.eventType,
        event.actorId,
        event.targetId,
        event.fieldName,
        event.oldValue,
        event.newValue,
        event.reason,
        event.createdAt.toIso8601String(),
      ],
    );
  }

  @override
  Future<List<AuditEvent>> getAuditEvents({String? targetId}) async {
    final results = targetId != null
        ? _db.select(
            'SELECT * FROM audit_events WHERE target_id = ? ORDER BY created_at DESC',
            [targetId],
          )
        : _db.select('SELECT * FROM audit_events ORDER BY created_at DESC');

    return results
        .map(
          (row) => AuditEvent(
            eventId: row['event_id'] as String,
            eventType: row['event_type'] as String,
            actorId: row['actor_id'] as String,
            targetId: row['target_id'] as String,
            fieldName: row['field_name'] as String,
            oldValue: row['old_value'] as String?,
            newValue: row['new_value'] as String,
            reason: row['reason'] as String,
            createdAt: DateTime.parse(row['created_at'] as String),
          ),
        )
        .toList();
  }

  @override
  Future<List<AuditEvent>> getUnsyncedAuditEvents() async {
    final results = _db.select(
      'SELECT * FROM audit_events WHERE is_synced = 0 ORDER BY created_at ASC',
    );
    return results
        .map(
          (row) => AuditEvent(
            eventId: row['event_id'] as String,
            eventType: row['event_type'] as String,
            actorId: row['actor_id'] as String,
            targetId: row['target_id'] as String,
            fieldName: row['field_name'] as String,
            oldValue: row['old_value'] as String?,
            newValue: row['new_value'] as String,
            reason: row['reason'] as String,
            createdAt: DateTime.parse(row['created_at'] as String),
          ),
        )
        .toList();
  }

  @override
  Future<void> markAuditEventsSynced(List<String> eventIds) async {
    if (eventIds.isEmpty) return;
    final placeholders = List.filled(eventIds.length, '?').join(',');
    _db.execute(
      'UPDATE audit_events SET is_synced = 1 WHERE event_id IN ($placeholders)',
      eventIds,
    );
  }

  SurveyQueueItem _rowToItem(sqlite.Row row) {
    return SurveyQueueItem(
      surveyId: row['survey_id'] as String,
      campaignId: row['campaign_id'] as String,
      tenantId: row['tenant_id'] as String,
      surveyorId: row['surveyor_id'] as String,
      state: QueueStateExtension.fromString(row['state'] as String),
      localAudioPath: row['local_audio_path'] as String,
      audioSha256: row['audio_sha256'] as String,
      fileSizeBytes: row['file_size_bytes'] as int,
      consentId: row['consent_id'] as String,
      consentLanguage: row['consent_language'] as String,
      consentNoticeVersion: row['consent_notice_version'] as String,
      consentMethod: row['consent_method'] as String,
      consentGrantedAt: DateTime.parse(row['consent_granted_at'] as String),
      gpsSamplesJson: row['gps_samples_json'] as String,
      retryCount: row['retry_count'] as int,
      lastError: row['last_error'] as String?,
      createdAt: DateTime.parse(row['created_at'] as String),
      updatedAt: DateTime.parse(row['updated_at'] as String),
    );
  }

  @override
  void close() {
    _db.close();
  }
}
