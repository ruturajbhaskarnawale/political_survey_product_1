import 'dart:async';
import '../../features/queue/queue_models.dart';

abstract class SurveyDatabase {
  Future<void> insertOrUpdate(SurveyQueueItem item);
  Future<SurveyQueueItem?> getSurvey(String surveyId);
  Future<List<SurveyQueueItem>> getPendingUploads();
  Future<List<SurveyQueueItem>> getAllSurveys();
  Future<void> updateState(String surveyId, QueueState newState, {String? error});
  Future<void> deleteSurvey(String surveyId);
}

class InMemorySurveyDatabase implements SurveyDatabase {
  final Map<String, SurveyQueueItem> _items = {};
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
        .where((s) => s.state == QueueState.queued || s.state == QueueState.failedRetryable)
        .toList();
  }

  @override
  Future<List<SurveyQueueItem>> getAllSurveys() async {
    return _items.values.toList();
  }

  @override
  Future<void> updateState(String surveyId, QueueState newState, {String? error}) async {
    final item = _items[surveyId];
    if (item != null) {
      if (!QueueStateMachine.canTransition(item.state, newState)) {
        throw StateError('Invalid state transition from ${item.state} to $newState');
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

  void _notify() {
    _streamController.add(_items.values.toList());
  }
}
