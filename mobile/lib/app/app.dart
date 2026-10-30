import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'router.dart';
import '../core/design/theme.dart';
import '../core/l10n/app_localizations.dart';
import '../features/home/presentation/home_providers.dart';

class FieldSurveyApp extends ConsumerWidget {
  const FieldSurveyApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    final selectedLang = ref.watch(selectedLanguageProvider);

    return MaterialApp.router(
      title: 'AI Field Survey',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: ThemeMode.system,
      routerConfig: router,
      locale: Locale(selectedLang),
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
    );
  }
}
