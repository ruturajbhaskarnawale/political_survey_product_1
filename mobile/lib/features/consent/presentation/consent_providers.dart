import 'package:flutter_riverpod/flutter_riverpod.dart';

class ConsentNotifier extends Notifier<bool> {
  @override
  bool build() => false;
  void setConsent(bool val) => state = val;
}

final consentGrantedProvider = NotifierProvider<ConsentNotifier, bool>(
  () => ConsentNotifier(),
);

class RespondentLanguageNotifier extends Notifier<String> {
  @override
  String build() => 'en'; // Default English; respondent can choose Marathi/Hindi via pill selector

  void setLanguage(String lang) => state = lang;
}

final respondentLanguageProvider =
    NotifierProvider<RespondentLanguageNotifier, String>(
  () => RespondentLanguageNotifier(),
);
