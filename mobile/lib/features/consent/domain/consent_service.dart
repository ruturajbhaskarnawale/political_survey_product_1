import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../queue/queue_models.dart';
import '../../../core/database/database_provider.dart';
import '../../../core/database/survey_database.dart';

class ConsentRecord {
  final String consentId;
  final String surveyId;
  final String noticeVersion;
  final String language;
  final String method; // 'tap' or 'verbal'
  final DateTime grantedAt;
  final bool isWithdrawn;

  const ConsentRecord({
    required this.consentId,
    required this.surveyId,
    required this.noticeVersion,
    required this.language,
    required this.method,
    required this.grantedAt,
    this.isWithdrawn = false,
  });
}

class ConsentService {
  final SurveyDatabase _db;
  final Map<String, ConsentRecord> _activeConsents = {};

  ConsentService(this._db);

  void recordConsent(ConsentRecord consent) {
    _activeConsents[consent.surveyId] = consent;
  }

  bool hasValidConsent(String surveyId) {
    final consent = _activeConsents[surveyId];
    if (consent == null) return false;
    return !consent.isWithdrawn;
  }

  Future<void> withdrawConsent(String surveyId) async {
    final consent = _activeConsents[surveyId];
    if (consent != null) {
      _activeConsents[surveyId] = ConsentRecord(
        consentId: consent.consentId,
        surveyId: consent.surveyId,
        noticeVersion: consent.noticeVersion,
        language: consent.language,
        method: consent.method,
        grantedAt: consent.grantedAt,
        isWithdrawn: true,
      );
    }
    // Update state machine in persistent SQLite database
    await _db.updateState(surveyId, QueueState.withdrawn);
  }

  ConsentRecord? getConsent(String surveyId) => _activeConsents[surveyId];
}

final consentServiceProvider = Provider<ConsentService>((ref) {
  final db = ref.watch(databaseProvider);
  return ConsentService(db);
});
