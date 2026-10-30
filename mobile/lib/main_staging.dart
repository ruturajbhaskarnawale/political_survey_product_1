import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:path_provider/path_provider.dart';

import 'app/app.dart';
import 'core/config/flavor_config.dart';
import 'core/database/database_provider.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  FlavorConfig.initialize(AppFlavor.staging);

  String? dbPath;
  try {
    final docsDir = await getApplicationDocumentsDirectory();
    dbPath = '${docsDir.path}/field_survey.db';
  } catch (_) {
    // Desktop/headless fallback
  }

  runApp(
    ProviderScope(
      overrides: [
        if (dbPath != null) databasePathProvider.overrideWithValue(dbPath),
      ],
      child: const FieldSurveyApp(),
    ),
  );
}
