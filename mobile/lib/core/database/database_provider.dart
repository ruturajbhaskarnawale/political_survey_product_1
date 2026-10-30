import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'survey_database.dart';

/// Configurable database path provider.
/// In production, this is overridden with the application documents directory path.
/// In unit/widget tests, it defaults to null (in-memory SQLite database).
final databasePathProvider = Provider<String?>((ref) => null);

final databaseProvider = Provider<SurveyDatabase>((ref) {
  final path = ref.watch(databasePathProvider);
  final SurveyDatabase db;
  if (path != null && path.isNotEmpty) {
    db = SqliteSurveyDatabase.openFile(path);
  } else {
    db = SqliteSurveyDatabase.inMemory();
  }
  ref.onDispose(() => db.close());
  return db;
});

final surveyDatabaseProvider = databaseProvider;
