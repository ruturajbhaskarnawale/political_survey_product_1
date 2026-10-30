import 'package:flutter_riverpod/flutter_riverpod.dart';

class PreRecordingChecklist {
  final bool microphonePermission;
  final bool locationPermission;
  final bool batterySufficient;
  final bool storageSufficient;

  const PreRecordingChecklist({
    this.microphonePermission = true,
    this.locationPermission = true,
    this.batterySufficient = true,
    this.storageSufficient = true,
  });

  bool get isReady =>
      microphonePermission &&
      locationPermission &&
      batterySufficient &&
      storageSufficient;
}

class ChecklistNotifier extends Notifier<PreRecordingChecklist> {
  @override
  PreRecordingChecklist build() => const PreRecordingChecklist();
  void updateChecklist(PreRecordingChecklist checklist) => state = checklist;
}

final checklistProvider =
    NotifierProvider<ChecklistNotifier, PreRecordingChecklist>(
      () => ChecklistNotifier(),
    );
