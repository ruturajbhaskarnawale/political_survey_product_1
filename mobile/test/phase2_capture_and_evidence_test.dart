import 'dart:io';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:crypto/crypto.dart';
import 'package:geolocator/geolocator.dart';

import 'package:field_survey_app/features/consent/domain/consent_service.dart';
import 'package:field_survey_app/features/location/domain/location_service.dart';
import 'package:field_survey_app/features/recording/domain/recording_service.dart';
import 'package:field_survey_app/features/recording/domain/sensor_service.dart';
import 'package:field_survey_app/features/recording/evidence_bundle.dart';
import 'package:field_survey_app/core/database/survey_database.dart';
import 'package:field_survey_app/features/queue/queue_models.dart';

class MockLocationServiceWithMockGps extends LocationService {
  @override
  Future<LocationFixResult> captureCurrentFix() async {
    final sample = GPSSample(
      lat: 18.5204,
      lng: 73.8567,
      accuracyM: 5.0,
      isMock: true, // Spoofed / Mock GPS detected
      timestamp: DateTime.now().toUtc(),
    );
    return LocationFixResult(
      sample: sample,
      isServiceEnabled: true,
      permission: LocationPermission.always,
    );
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  // Setup platform channel mock handlers for headless test execution
  setUpAll(() {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      const MethodChannel('com.llfbandit.record/messages'),
      (MethodCall call) async {
        if (call.method == 'create') return 'test-recorder-id';
        if (call.method == 'hasPermission') return true;
        if (call.method == 'start') return null;
        if (call.method == 'stop') return null;
        if (call.method == 'getAmplitude') return {'current': -12.0, 'max': -5.0};
        if (call.method == 'dispose') return null;
        return null;
      },
    );

    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      const MethodChannel('plugins.flutter.io/path_provider'),
      (MethodCall call) async {
        return Directory.systemTemp.path;
      },
    );

    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger.setMockMethodCallHandler(
      const MethodChannel('flutter.baseflow.com/permissions/methods'),
      (MethodCall call) async {
        return 1; // granted
      },
    );
  });

  group('Phase 2: Real Capture, Sensors & Evidence Integrity Tests', () {
    late InMemorySurveyDatabase db;
    late ConsentService consentService;
    late LocationService locationService;
    late RecordingService recordingService;

    setUp(() {
      db = InMemorySurveyDatabase();
      consentService = ConsentService(db);
      locationService = LocationService();
      recordingService = RecordingService(consentService, locationService);
    });

    tearDown(() {
      recordingService.dispose();
    });

    test('Rule 4: RecordingService REFUSES to start without persisted consent (Fail Closed)', () async {
      const surveyWithoutConsent = 'survey-no-consent-123';

      // Ensure no consent is recorded
      expect(consentService.hasValidConsent(surveyWithoutConsent), isFalse);

      // Attempting to record must throw ConsentMandatoryException
      expect(
        () async => await recordingService.startRecording(surveyId: surveyWithoutConsent),
        throwsA(isA<ConsentMandatoryException>()),
      );
    });

    test('Recording starts when valid consent is recorded and computes real matching SHA-256', () async {
      const validSurveyId = 'survey-with-consent-456';

      // Persist valid affirmative consent
      consentService.recordConsent(
        ConsentRecord(
          consentId: 'consent-456',
          surveyId: validSurveyId,
          noticeVersion: 'v2025.1',
          language: 'en',
          method: 'affirmative_tap',
          grantedAt: DateTime.now().toUtc(),
        ),
      );

      expect(consentService.hasValidConsent(validSurveyId), isTrue);

      // Start recording
      await recordingService.startRecording(surveyId: validSurveyId);
      expect(recordingService.isRecording, isTrue);

      // Stop recording
      final result = await recordingService.stopRecording();
      expect(recordingService.isRecording, isFalse);

      // Verify authentic SHA-256 calculation
      final physicalFile = File(result.localAudioPath);
      expect(physicalFile.existsSync(), isTrue);

      final fileBytes = physicalFile.readAsBytesSync();
      final expectedSha256 = sha256.convert(fileBytes).toString();

      // Client hash MUST match byte-for-byte with file bytes
      expect(result.audioSha256, equals(expectedSha256));
      expect(result.evidenceBundle.audioSha256, equals(expectedSha256));
      expect(result.fileSizeBytes, equals(fileBytes.length));

      // Cleanup
      if (physicalFile.existsSync()) {
        try {
          physicalFile.deleteSync();
        } catch (_) {}
      }
    });

    test('SensorService silently detects Mock GPS without blocking surveyor (GAP-05)', () async {
      final mockGpsService = MockLocationServiceWithMockGps();
      final sensorService = SensorService(mockGpsService);

      final report = await sensorService.runDiagnostics();

      expect(report.isMockGpsDetected, isTrue);
      // Under GAP-05 / Rule 5, mock GPS is silently tagged for supervisor review, not blocked for surveyor
      expect(report.locationStatus, isNot(SensorCheckStatus.blocked));
      expect(report.isReadyToRecord, isTrue);
    });

    test('Offline Queue: survives simulated flight mode and recovers on sync', () async {
      const offlineSurveyId = 'survey-offline-789';

      final queueItem = SurveyQueueItem(
        surveyId: offlineSurveyId,
        campaignId: 'camp-pune',
        tenantId: 'tenant-alpha',
        surveyorId: 'usr-surv-01',
        state: QueueState.recorded,
        localAudioPath: '/sandbox/audio/$offlineSurveyId.wav',
        audioSha256: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
        fileSizeBytes: 1024,
        consentId: 'consent-789',
        consentLanguage: 'mr',
        consentNoticeVersion: 'v2025.1',
        consentMethod: 'affirmative_tap',
        consentGrantedAt: DateTime.now().toUtc(),
        gpsSamplesJson: '[]',
        retryCount: 0,
        createdAt: DateTime.now().toUtc(),
        updatedAt: DateTime.now().toUtc(),
      );

      // Save while offline
      await db.insertOrUpdate(queueItem);
      await db.updateState(offlineSurveyId, QueueState.queued);

      // Verify queued in offline database
      var pending = await db.getPendingUploads();
      expect(pending.length, 1);
      expect(pending.first.surveyId, offlineSurveyId);
      expect(pending.first.state, QueueState.queued);

      // Transition to uploading
      await db.updateState(offlineSurveyId, QueueState.uploading);
      var current = await db.getSurvey(offlineSurveyId);
      expect(current!.state, QueueState.uploading);

      // Simulate successful network sync
      await db.updateState(offlineSurveyId, QueueState.uploaded);
      current = await db.getSurvey(offlineSurveyId);
      expect(current!.state, QueueState.uploaded);

      // Pending queue is now empty
      pending = await db.getPendingUploads();
      expect(pending.isEmpty, isTrue);
    });
  });
}
