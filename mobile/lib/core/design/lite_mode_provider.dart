import 'package:flutter_riverpod/flutter_riverpod.dart';

class LiteModeNotifier extends Notifier<bool> {
  @override
  bool build() => false;

  void toggle() => state = !state;
  void setLiteMode(bool enabled) => state = enabled;
}

final liteModeProvider = NotifierProvider<LiteModeNotifier, bool>(
  () => LiteModeNotifier(),
);
