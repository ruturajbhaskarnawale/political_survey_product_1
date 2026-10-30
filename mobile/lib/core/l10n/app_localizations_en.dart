// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'Field Survey Engine';

  @override
  String get selectLanguage => 'Select Survey Language';

  @override
  String get startHouseholdSurvey => 'Start New Household Survey';

  @override
  String get viewOfflineQueue => 'View Offline Queue Status';

  @override
  String get offlineSyncQueue => 'Offline Sync Queue';

  @override
  String get emptyQueue => 'No surveys in local offline queue';

  @override
  String get surveyLabel => 'Survey';

  @override
  String get statusLabel => 'Status';

  @override
  String get consentTitle => 'DPDP Consent Notice';

  @override
  String get affirmativeConsent => 'Affirmative Consent: Tap to Agree';

  @override
  String get declineConsent => 'Respondent Declined Consent';

  @override
  String get preRecordingChecklist => 'Pre-Recording Checklist';

  @override
  String get microphonePermission => 'Microphone Permission Available';

  @override
  String get locationPermission => 'Location & GPS Active';

  @override
  String get batterySufficient => 'Battery Level Sufficient (>15%)';

  @override
  String get storageSufficient => 'Storage Space Available (>100MB)';

  @override
  String get proceedToRecording => 'Proceed to Interview Recording';

  @override
  String get consentError =>
      'Consent record mandatory before pre-recording checks.';

  @override
  String get recordingInProgress => 'RECORDING IN PROGRESS';

  @override
  String get readyToRecord => 'READY TO RECORD';

  @override
  String get saveAndEnqueue => 'Save & Enqueue Survey';

  @override
  String get surveyEvidence => 'Survey Evidence';

  @override
  String get supervisorReview => 'Supervisor QA Review';

  @override
  String get relevantIssue => 'Relevant Issue';

  @override
  String get offTopic => 'Off-Topic';

  @override
  String get uncertain => 'Uncertain';

  @override
  String get navHome => 'Home';

  @override
  String get navQueue => 'Queue';

  @override
  String get navEvidence => 'Evidence';

  @override
  String get navReview => 'Review';

  @override
  String get navSettings => 'Settings';

  @override
  String get loginTitle => 'Surveyor Sign-In';

  @override
  String get emailLabel => 'Email Address';

  @override
  String get passwordLabel => 'Password';

  @override
  String get signInButton => 'Sign In';

  @override
  String get signOutButton => 'Sign Out';

  @override
  String get offlineMode => 'Offline Mode';

  @override
  String get onlineMode => 'Online';

  @override
  String get onboardingWelcomeTitle => 'Field Survey System';

  @override
  String get appLockTitle => 'App Locked';

  @override
  String get appLockSubtitle => 'Enter 6-digit security PIN to unlock';

  @override
  String get appLockEnterPin => 'Enter Security PIN';

  @override
  String get assignmentTitle => 'Select Household Assignment';

  @override
  String get assignedWards => 'Assigned Ward Households';

  @override
  String get startFreeformSurvey => 'Start Free-Form Walk-in Household';

  @override
  String get consentReceiptTitle => 'Consent Letter Receipt';

  @override
  String get citizenPhoneLabel => 'Citizen Mobile Number (Optional)';

  @override
  String get shareReceiptButton => 'Send Receipt via SMS / WhatsApp';

  @override
  String get demographicsTitle => 'Respondent Demographics & Issues';

  @override
  String get ageBracketLabel => 'Age Bracket';

  @override
  String get genderLabel => 'Gender';

  @override
  String get primaryIssueLabel => 'Primary Civic Concern';

  @override
  String get proceedAudioButton => 'Proceed with Audio Interview';

  @override
  String get proceedFormOnlyButton => 'Submit Structured Survey Only';

  @override
  String get surveysHubTitle => 'Surveys & Offline Sync';

  @override
  String get offlineQueueTab => 'Offline Queue';

  @override
  String get surveyHistoryTab => 'History';

  @override
  String get syncAllNow => 'Sync All Now';

  @override
  String get surveyDetailTitle => 'Survey Detail';

  @override
  String get evidenceIntegrity => 'Evidence Integrity';

  @override
  String get processWithdrawalButton => 'Process Citizen Withdrawal Request';

  @override
  String get supervisorOversightTitle =>
      'Supervisor Oversight: AI Classification';

  @override
  String get reviewQueueTitle => 'Supervisor Review Queue';
}
