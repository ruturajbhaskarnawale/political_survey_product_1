import 'dart:async';
import 'dart:convert';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../queue_models.dart';
import '../../../core/database/database_provider.dart';
import '../../../core/database/survey_database.dart';
import '../../../core/network/api_client.dart';
import '../../../core/logging/app_logger.dart';

class SyncStatus {
  final bool isSyncing;
  final int pendingCount;
  final DateTime? lastSyncTime;
  final String? lastError;

  const SyncStatus({
    this.isSyncing = false,
    this.pendingCount = 0,
    this.lastSyncTime,
    this.lastError,
  });

  SyncStatus copyWith({
    bool? isSyncing,
    int? pendingCount,
    DateTime? lastSyncTime,
    String? lastError,
  }) {
    return SyncStatus(
      isSyncing: isSyncing ?? this.isSyncing,
      pendingCount: pendingCount ?? this.pendingCount,
      lastSyncTime: lastSyncTime ?? this.lastSyncTime,
      lastError: lastError,
    );
  }
}

class SyncDaemonService extends Notifier<SyncStatus> {
  late final SurveyDatabase _db;
  late final ApiClient _apiClient;
  StreamSubscription<List<ConnectivityResult>>? _connectivitySubscription;

  @override
  SyncStatus build() {
    _db = ref.watch(databaseProvider);
    _apiClient = ref.watch(apiClientProvider);

    // Listen to network changes
    _connectivitySubscription?.cancel();
    _connectivitySubscription = Connectivity().onConnectivityChanged.listen((
      results,
    ) {
      final isOnline = results.any((r) => r != ConnectivityResult.none);
      AppLogger.i(
        'SyncDaemonService',
        'Network connectivity changed: isOnline=$isOnline',
      );
      if (isOnline) {
        syncPendingUploads();
      }
    });

    ref.onDispose(() {
      _connectivitySubscription?.cancel();
    });

    return const SyncStatus();
  }

  Future<void> syncPendingUploads() async {
    if (state.isSyncing) return;

    final pending = await _db.getPendingUploads();
    if (pending.isEmpty) {
      await _syncAuditAndAccessLogs();
      state = state.copyWith(
        pendingCount: 0,
        lastSyncTime: DateTime.now().toUtc(),
      );
      return;
    }

    state = state.copyWith(
      isSyncing: true,
      pendingCount: pending.length,
      lastError: null,
    );
    AppLogger.i(
      'SyncDaemonService',
      'Initiating background sync for ${pending.length} pending surveys',
    );

    for (final item in pending) {
      try {
        await _db.updateState(item.surveyId, QueueState.uploading);

        final bundleJson = jsonEncode({
          'audio_sha256': item.audioSha256,
          'consent_id': item.consentId,
          'consent_language': item.consentLanguage,
          'gps_samples': item.gpsSamplesJson,
        });

        // Upload through typed ApiClient with hash verification
        await _apiClient.uploadEvidenceBundle(
          surveyId: item.surveyId,
          evidenceBundleJson: bundleJson,
          localAudioPath: item.localAudioPath,
        );

        await _db.updateState(item.surveyId, QueueState.uploaded);
        AppLogger.i(
          'SyncDaemonService',
          'Survey ${item.surveyId} successfully uploaded & verified',
        );
      } catch (e) {
        AppLogger.w(
          'SyncDaemonService',
          'Upload failed for ${item.surveyId}, scheduling backoff',
          e,
        );
        await _db.updateState(
          item.surveyId,
          QueueState.failedRetryable,
          error: e.toString(),
        );
      }
    }

    final remaining = await _db.getPendingUploads();

    // Sync unsynced audit events and access logs
    await _syncAuditAndAccessLogs();

    state = state.copyWith(
      isSyncing: false,
      pendingCount: remaining.length,
      lastSyncTime: DateTime.now().toUtc(),
    );
  }

  Future<void> _syncAuditAndAccessLogs() async {
    try {
      final unsyncedAudit = await _db.getUnsyncedAuditEvents();
      if (unsyncedAudit.isNotEmpty) {
        final payload = unsyncedAudit
            .map(
              (e) => {
                'event_id': e.eventId,
                'event_type': e.eventType,
                'actor_id': e.actorId,
                'target_id': e.targetId,
                'field_name': e.fieldName,
                'old_value': e.oldValue,
                'new_value': e.newValue,
                'reason': e.reason,
                'created_at': e.createdAt.toIso8601String(),
              },
            )
            .toList();
        final success = await _apiClient.syncAuditEvents(payload);
        if (success) {
          await _db.markAuditEventsSynced(
            unsyncedAudit.map((e) => e.eventId).toList(),
          );
          AppLogger.i(
            'SyncDaemonService',
            'Synced ${unsyncedAudit.length} audit events',
          );
        }
      }

      final unsyncedLogs = await _db.getUnsyncedAccessLogs();
      if (unsyncedLogs.isNotEmpty) {
        final payload = unsyncedLogs
            .map(
              (l) => {
                'log_id': l.logId,
                'survey_id': l.surveyId,
                'classification_id': l.classificationId,
                'user_id': l.userId,
                'start_ms': l.startMs,
                'end_ms': l.endMs,
                'access_type': l.accessType,
                'accessed_at': l.accessedAt.toIso8601String(),
              },
            )
            .toList();
        final success = await _apiClient.syncAccessLogs(payload);
        if (success) {
          await _db.markAccessLogsSynced(
            unsyncedLogs.map((l) => l.logId).toList(),
          );
          AppLogger.i(
            'SyncDaemonService',
            'Synced ${unsyncedLogs.length} access logs',
          );
        }
      }
    } catch (e) {
      AppLogger.w('SyncDaemonService', 'Error syncing audit/access logs: $e');
    }
  }

  bool canSafelyLogout() {
    return state.pendingCount == 0;
  }
}

final syncDaemonProvider = NotifierProvider<SyncDaemonService, SyncStatus>(
  () => SyncDaemonService(),
);
