import 'package:flutter_riverpod/flutter_riverpod.dart';

class LanguageNotifier extends Notifier<String> {
  @override
  String build() => 'en';
  void setLanguage(String lang) => state = lang;
}

final selectedLanguageProvider = NotifierProvider<LanguageNotifier, String>(
  () => LanguageNotifier(),
);
