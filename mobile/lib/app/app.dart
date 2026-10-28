import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:uuid/uuid.dart';

import '../core/database/survey_database.dart';
import '../features/consent/consent_notices.dart';
import '../features/queue/queue_models.dart';

// Pre-recording Checklist Model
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
      microphonePermission && locationPermission && batterySufficient && storageSufficient;
}

// Providers
final databaseProvider = Provider<SurveyDatabase>((ref) {
  return InMemorySurveyDatabase();
});

final selectedLanguageProvider = NotifierProvider<LanguageNotifier, String>(() => LanguageNotifier());

class LanguageNotifier extends Notifier<String> {
  @override
  String build() => 'en';
  void setLanguage(String lang) => state = lang;
}

final consentGrantedProvider = NotifierProvider<ConsentNotifier, bool>(() => ConsentNotifier());

class ConsentNotifier extends Notifier<bool> {
  @override
  bool build() => false;
  void setConsent(bool val) => state = val;
}

final checklistProvider = NotifierProvider<ChecklistNotifier, PreRecordingChecklist>(() => ChecklistNotifier());

class ChecklistNotifier extends Notifier<PreRecordingChecklist> {
  @override
  PreRecordingChecklist build() => const PreRecordingChecklist();
  void updateChecklist(PreRecordingChecklist checklist) => state = checklist;
}

// App Router
final routerProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: '/',
    routes: [
      GoRoute(
        path: '/',
        builder: (context, state) => const HomeScreen(),
      ),
      GoRoute(
        path: '/consent',
        builder: (context, state) => const ConsentScreen(),
      ),
      GoRoute(
        path: '/checklist',
        builder: (context, state) => const ChecklistScreen(),
      ),
      GoRoute(
        path: '/record',
        builder: (context, state) => const RecordingScreen(),
      ),
      GoRoute(
        path: '/queue',
        builder: (context, state) => const QueueStatusScreen(),
      ),
    ],
  );
});

class FieldSurveyApp extends ConsumerWidget {
  const FieldSurveyApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    return MaterialApp.router(
      title: 'AI Field Survey',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.indigo),
        useMaterial3: true,
      ),
      routerConfig: router,
    );
  }
}

// ----------------- SCREENS -----------------

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lang = ref.watch(selectedLanguageProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Field Survey Engine')),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  children: [
                    const Text('Select Survey Language / भाषा / भाषा निवडा:',
                        style: TextStyle(fontWeight: FontWeight.bold)),
                    const SizedBox(height: 12),
                    SegmentedButton<String>(
                      segments: const [
                        ButtonSegment(value: 'en', label: Text('English')),
                        ButtonSegment(value: 'hi', label: Text('हिन्दी')),
                        ButtonSegment(value: 'mr', label: Text('मराठी')),
                      ],
                      selected: {lang},
                      onSelectionChanged: (newVal) {
                        ref.read(selectedLanguageProvider.notifier).setLanguage(newVal.first);
                      },
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 24),
            ElevatedButton.icon(
              icon: const Icon(Icons.assignment_add),
              label: const Text('Start New Household Survey'),
              style: ElevatedButton.styleFrom(padding: const EdgeInsets.all(16)),
              onPressed: () => context.push('/consent'),
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              icon: const Icon(Icons.cloud_sync),
              label: const Text('View Offline Queue Status'),
              style: OutlinedButton.styleFrom(padding: const EdgeInsets.all(16)),
              onPressed: () => context.push('/queue'),
            ),
          ],
        ),
      ),
    );
  }
}

class ConsentScreen extends ConsumerWidget {
  const ConsentScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lang = ref.watch(selectedLanguageProvider);
    final notice = ConsentNotice.getNotice(lang);

    return Scaffold(
      appBar: AppBar(title: Text(notice.title)),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Card(
                color: Colors.blue.shade50,
                child: Padding(
                  padding: const EdgeInsets.all(16.0),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(notice.title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                      const Divider(),
                      Text(notice.purposeText, style: const TextStyle(fontSize: 14)),
                      const SizedBox(height: 8),
                      Text(notice.dataCollectedText, style: const TextStyle(fontSize: 14)),
                      const SizedBox(height: 8),
                      Text(notice.retentionText, style: const TextStyle(fontSize: 14)),
                      const SizedBox(height: 8),
                      Text(notice.withdrawalText, style: const TextStyle(fontSize: 14, color: Colors.blueGrey)),
                      const SizedBox(height: 8),
                      Text(notice.dpoContactText, style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic)),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 24),
              ElevatedButton.icon(
                icon: const Icon(Icons.check_circle, color: Colors.green),
                label: const Text('Affirmative Consent: Tap to Agree'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.green.shade50,
                  padding: const EdgeInsets.all(16),
                ),
                onPressed: () {
                  ref.read(consentGrantedProvider.notifier).setConsent(true);
                  context.push('/checklist');
                },
              ),
              const SizedBox(height: 12),
              OutlinedButton.icon(
                icon: const Icon(Icons.close, color: Colors.red),
                label: const Text('Respondent Declined Consent'),
                onPressed: () {
                  ref.read(consentGrantedProvider.notifier).setConsent(false);
                  context.pop();
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class ChecklistScreen extends ConsumerWidget {
  const ChecklistScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final hasConsent = ref.watch(consentGrantedProvider);
    final checklist = ref.watch(checklistProvider);

    if (!hasConsent) {
      return Scaffold(
        appBar: AppBar(title: const Text('Consent Error')),
        body: const Center(
          child: Text('Consent record mandatory before pre-recording checks.',
              style: TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Pre-Recording Checklist')),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          children: [
            CheckboxListTile(
              title: const Text('Microphone Permission Available'),
              value: checklist.microphonePermission,
              onChanged: null,
            ),
            CheckboxListTile(
              title: const Text('Location & GPS Active'),
              value: checklist.locationPermission,
              onChanged: null,
            ),
            CheckboxListTile(
              title: const Text('Battery Level Sufficient (>15%)'),
              value: checklist.batterySufficient,
              onChanged: null,
            ),
            CheckboxListTile(
              title: const Text('Storage Space Available (>100MB)'),
              value: checklist.storageSufficient,
              onChanged: null,
            ),
            const Spacer(),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                minimumSize: const Size.fromHeight(50),
                backgroundColor: checklist.isReady ? Colors.indigo : Colors.grey,
                foregroundColor: Colors.white,
              ),
              onPressed: checklist.isReady
                  ? () => context.push('/record')
                  : null,
              child: const Text('Proceed to Interview Recording'),
            ),
          ],
        ),
      ),
    );
  }
}

class RecordingScreen extends ConsumerStatefulWidget {
  const RecordingScreen({super.key});

  @override
  ConsumerState<RecordingScreen> createState() => _RecordingScreenState();
}

class _RecordingScreenState extends ConsumerState<RecordingScreen> {
  bool _isRecording = false;
  final int _secondsElapsed = 0;

  void _toggleRecording() {
    setState(() {
      _isRecording = !_isRecording;
    });
  }

  Future<void> _submitSurvey() async {
    final db = ref.read(databaseProvider);
    final lang = ref.read(selectedLanguageProvider);

    const fakeAudioSha256 = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
    final surveyId = const Uuid().v4();

    final item = SurveyQueueItem(
      surveyId: surveyId,
      campaignId: 'camp-default-1',
      tenantId: 'tenant-alpha',
      surveyorId: 'user-surveyor-1',
      state: QueueState.recorded,
      localAudioPath: '/data/user/0/com.fieldsurvey.app/audio/$surveyId.wav',
      audioSha256: fakeAudioSha256,
      fileSizeBytes: 1024 * 512,
      consentId: const Uuid().v4(),
      consentLanguage: lang,
      consentNoticeVersion: ConsentNotice.currentVersion,
      consentMethod: 'tap',
      consentGrantedAt: DateTime.now(),
      gpsSamplesJson: '[]',
      createdAt: DateTime.now(),
      updatedAt: DateTime.now(),
    );

    await db.insertOrUpdate(item);
    await db.updateState(surveyId, QueueState.queued);

    if (mounted) {
      context.go('/queue');
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Field Interview Recording')),
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            // Visible Recording Indicator (F2 / Anti-covert rule)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
              decoration: BoxDecoration(
                color: _isRecording ? Colors.red.shade100 : Colors.grey.shade200,
                borderRadius: BorderRadius.circular(30),
                border: Border.all(
                  color: _isRecording ? Colors.red : Colors.grey,
                  width: 2,
                ),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    _isRecording ? Icons.mic : Icons.mic_off,
                    color: _isRecording ? Colors.red : Colors.grey,
                  ),
                  const SizedBox(width: 8),
                  Text(
                    _isRecording ? 'RECORDING IN PROGRESS' : 'READY TO RECORD',
                    style: TextStyle(
                      fontWeight: FontWeight.bold,
                      color: _isRecording ? Colors.red : Colors.grey.shade800,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 32),
            Text(
              '${(_secondsElapsed ~/ 60).toString().padLeft(2, '0')}:${(_secondsElapsed % 60).toString().padLeft(2, '0')}',
              style: const TextStyle(fontSize: 48, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 32),
            IconButton(
              iconSize: 72,
              icon: Icon(
                _isRecording ? Icons.stop_circle : Icons.play_circle_filled,
                color: _isRecording ? Colors.red : Colors.indigo,
              ),
              onPressed: _toggleRecording,
            ),
            const SizedBox(height: 48),
            ElevatedButton.icon(
              icon: const Icon(Icons.check),
              label: const Text('Save & Enqueue Survey'),
              onPressed: _submitSurvey,
            ),
          ],
        ),
      ),
    );
  }
}

class QueueStatusScreen extends ConsumerWidget {
  const QueueStatusScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final db = ref.watch(databaseProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Offline Sync Queue'),
        actions: [
          IconButton(
            icon: const Icon(Icons.home),
            onPressed: () => context.go('/'),
          )
        ],
      ),
      body: FutureBuilder<List<SurveyQueueItem>>(
        future: db.getAllSurveys(),
        builder: (context, snapshot) {
          final surveys = snapshot.data ?? [];
          if (surveys.isEmpty) {
            return const Center(child: Text('No surveys in local offline queue'));
          }

          return ListView.builder(
            itemCount: surveys.length,
            itemBuilder: (context, index) {
              final s = surveys[index];
              return ListTile(
                leading: CircleAvatar(
                  backgroundColor: _getStateColor(s.state),
                  child: Text(s.state.name[0]),
                ),
                title: Text('Survey: ${s.surveyId.substring(0, 8)}...'),
                subtitle: Text('Status: ${s.state.name} • Lang: ${s.consentLanguage}'),
                trailing: Text('${s.fileSizeBytes ~/ 1024} KB'),
              );
            },
          );
        },
      ),
    );
  }

  Color _getStateColor(QueueState state) {
    switch (state) {
      case QueueState.queued:
        return Colors.orange;
      case QueueState.uploading:
        return Colors.blue;
      case QueueState.uploaded:
      case QueueState.processed:
        return Colors.green;
      case QueueState.failedRetryable:
      case QueueState.failedNeedsAttention:
        return Colors.red;
      case QueueState.withdrawn:
        return Colors.grey;
      default:
        return Colors.blueGrey;
    }
  }
}
