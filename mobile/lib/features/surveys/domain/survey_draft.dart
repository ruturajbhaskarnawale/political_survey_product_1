import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';

class SurveyDraft {
  final String surveyId;
  final String mode; // 'assigned' | 'freeform'
  final String? householdTargetId;
  final String householdAddress;
  final String? householdHead;
  final String ward;
  final String language;
  final String consentReferenceCode;
  final String? respondentPhone;
  final bool consentGranted;
  final String? ageBracket;
  final String? gender;
  final String? primaryIssue;
  final String? secondaryIssue;
  final bool hasAudio;
  final int audioDurationSec;
  final String? audioFilePath;
  final String? audioSha256;
  final bool isMockGps;
  final double? gpsAccuracyM;

  const SurveyDraft({
    required this.surveyId,
    this.mode = 'freeform',
    this.householdTargetId,
    this.householdAddress = 'Free-Form Household Walk-in',
    this.householdHead,
    this.ward = 'Ward 42 (Pune South)',
    this.language = 'en',
    required this.consentReferenceCode,
    this.respondentPhone,
    this.consentGranted = false,
    this.ageBracket,
    this.gender,
    this.primaryIssue,
    this.secondaryIssue,
    this.hasAudio = false,
    this.audioDurationSec = 0,
    this.audioFilePath,
    this.audioSha256,
    this.isMockGps = false,
    this.gpsAccuracyM,
  });

  SurveyDraft copyWith({
    String? surveyId,
    String? mode,
    String? householdTargetId,
    String? householdAddress,
    String? householdHead,
    String? ward,
    String? language,
    String? consentReferenceCode,
    String? respondentPhone,
    bool? consentGranted,
    String? ageBracket,
    String? gender,
    String? primaryIssue,
    String? secondaryIssue,
    bool? hasAudio,
    int? audioDurationSec,
    String? audioFilePath,
    String? audioSha256,
    bool? isMockGps,
    double? gpsAccuracyM,
  }) {
    return SurveyDraft(
      surveyId: surveyId ?? this.surveyId,
      mode: mode ?? this.mode,
      householdTargetId: householdTargetId ?? this.householdTargetId,
      householdAddress: householdAddress ?? this.householdAddress,
      householdHead: householdHead ?? this.householdHead,
      ward: ward ?? this.ward,
      language: language ?? this.language,
      consentReferenceCode: consentReferenceCode ?? this.consentReferenceCode,
      respondentPhone: respondentPhone ?? this.respondentPhone,
      consentGranted: consentGranted ?? this.consentGranted,
      ageBracket: ageBracket ?? this.ageBracket,
      gender: gender ?? this.gender,
      primaryIssue: primaryIssue ?? this.primaryIssue,
      secondaryIssue: secondaryIssue ?? this.secondaryIssue,
      hasAudio: hasAudio ?? this.hasAudio,
      audioDurationSec: audioDurationSec ?? this.audioDurationSec,
      audioFilePath: audioFilePath ?? this.audioFilePath,
      audioSha256: audioSha256 ?? this.audioSha256,
      isMockGps: isMockGps ?? this.isMockGps,
      gpsAccuracyM: gpsAccuracyM ?? this.gpsAccuracyM,
    );
  }
}

class SurveyDraftNotifier extends Notifier<SurveyDraft?> {
  @override
  SurveyDraft? build() => null;

  void startNewDraft({
    String mode = 'freeform',
    String? householdTargetId,
    String householdAddress = 'Free-Form Household Walk-in',
    String? householdHead,
    String ward = 'Ward 42 (Pune South)',
    String language = 'en',
  }) {
    final newId = const Uuid().v4();
    final refCode = 'PNE-${newId.substring(0, 4).toUpperCase()}-X';

    state = SurveyDraft(
      surveyId: newId,
      mode: mode,
      householdTargetId: householdTargetId,
      householdAddress: householdAddress,
      householdHead: householdHead,
      ward: ward,
      language: language,
      consentReferenceCode: refCode,
    );
  }

  void updateConsent({required bool granted, String? phone}) {
    if (state != null) {
      state = state!.copyWith(
        consentGranted: granted,
        respondentPhone: phone,
      );
    }
  }

  void updateDemographics({
    String? ageBracket,
    String? gender,
    String? primaryIssue,
  }) {
    if (state != null) {
      state = state!.copyWith(
        ageBracket: ageBracket,
        gender: gender,
        primaryIssue: primaryIssue,
      );
    }
  }

  void updateAudioEvidence({
    required String filePath,
    required String sha256,
    required int durationSec,
    bool isMockGps = false,
    double? gpsAccuracyM,
  }) {
    if (state != null) {
      state = state!.copyWith(
        hasAudio: true,
        audioFilePath: filePath,
        audioSha256: sha256,
        audioDurationSec: durationSec,
        isMockGps: isMockGps,
        gpsAccuracyM: gpsAccuracyM,
      );
    }
  }

  void discardDraft() {
    state = null;
  }
}

final surveyDraftProvider = NotifierProvider<SurveyDraftNotifier, SurveyDraft?>(
  () => SurveyDraftNotifier(),
);

