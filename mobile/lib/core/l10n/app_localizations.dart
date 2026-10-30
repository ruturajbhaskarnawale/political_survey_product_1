import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_hi.dart';
import 'app_localizations_mr.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('hi'),
    Locale('mr'),
  ];

  /// No description provided for @appTitle.
  ///
  /// In en, this message translates to:
  /// **'Field Survey Engine'**
  String get appTitle;

  /// No description provided for @selectLanguage.
  ///
  /// In en, this message translates to:
  /// **'Select Survey Language'**
  String get selectLanguage;

  /// No description provided for @startHouseholdSurvey.
  ///
  /// In en, this message translates to:
  /// **'Start New Household Survey'**
  String get startHouseholdSurvey;

  /// No description provided for @viewOfflineQueue.
  ///
  /// In en, this message translates to:
  /// **'View Offline Queue Status'**
  String get viewOfflineQueue;

  /// No description provided for @offlineSyncQueue.
  ///
  /// In en, this message translates to:
  /// **'Offline Sync Queue'**
  String get offlineSyncQueue;

  /// No description provided for @emptyQueue.
  ///
  /// In en, this message translates to:
  /// **'No surveys in local offline queue'**
  String get emptyQueue;

  /// No description provided for @surveyLabel.
  ///
  /// In en, this message translates to:
  /// **'Survey'**
  String get surveyLabel;

  /// No description provided for @statusLabel.
  ///
  /// In en, this message translates to:
  /// **'Status'**
  String get statusLabel;

  /// No description provided for @consentTitle.
  ///
  /// In en, this message translates to:
  /// **'DPDP Consent Notice'**
  String get consentTitle;

  /// No description provided for @affirmativeConsent.
  ///
  /// In en, this message translates to:
  /// **'Affirmative Consent: Tap to Agree'**
  String get affirmativeConsent;

  /// No description provided for @declineConsent.
  ///
  /// In en, this message translates to:
  /// **'Respondent Declined Consent'**
  String get declineConsent;

  /// No description provided for @preRecordingChecklist.
  ///
  /// In en, this message translates to:
  /// **'Pre-Recording Checklist'**
  String get preRecordingChecklist;

  /// No description provided for @microphonePermission.
  ///
  /// In en, this message translates to:
  /// **'Microphone Permission Available'**
  String get microphonePermission;

  /// No description provided for @locationPermission.
  ///
  /// In en, this message translates to:
  /// **'Location & GPS Active'**
  String get locationPermission;

  /// No description provided for @batterySufficient.
  ///
  /// In en, this message translates to:
  /// **'Battery Level Sufficient (>15%)'**
  String get batterySufficient;

  /// No description provided for @storageSufficient.
  ///
  /// In en, this message translates to:
  /// **'Storage Space Available (>100MB)'**
  String get storageSufficient;

  /// No description provided for @proceedToRecording.
  ///
  /// In en, this message translates to:
  /// **'Proceed to Interview Recording'**
  String get proceedToRecording;

  /// No description provided for @consentError.
  ///
  /// In en, this message translates to:
  /// **'Consent record mandatory before pre-recording checks.'**
  String get consentError;

  /// No description provided for @recordingInProgress.
  ///
  /// In en, this message translates to:
  /// **'RECORDING IN PROGRESS'**
  String get recordingInProgress;

  /// No description provided for @readyToRecord.
  ///
  /// In en, this message translates to:
  /// **'READY TO RECORD'**
  String get readyToRecord;

  /// No description provided for @saveAndEnqueue.
  ///
  /// In en, this message translates to:
  /// **'Save & Enqueue Survey'**
  String get saveAndEnqueue;

  /// No description provided for @surveyEvidence.
  ///
  /// In en, this message translates to:
  /// **'Survey Evidence'**
  String get surveyEvidence;

  /// No description provided for @supervisorReview.
  ///
  /// In en, this message translates to:
  /// **'Supervisor QA Review'**
  String get supervisorReview;

  /// No description provided for @relevantIssue.
  ///
  /// In en, this message translates to:
  /// **'Relevant Issue'**
  String get relevantIssue;

  /// No description provided for @offTopic.
  ///
  /// In en, this message translates to:
  /// **'Off-Topic'**
  String get offTopic;

  /// No description provided for @uncertain.
  ///
  /// In en, this message translates to:
  /// **'Uncertain'**
  String get uncertain;

  /// No description provided for @navHome.
  ///
  /// In en, this message translates to:
  /// **'Home'**
  String get navHome;

  /// No description provided for @navQueue.
  ///
  /// In en, this message translates to:
  /// **'Queue'**
  String get navQueue;

  /// No description provided for @navEvidence.
  ///
  /// In en, this message translates to:
  /// **'Evidence'**
  String get navEvidence;

  /// No description provided for @navReview.
  ///
  /// In en, this message translates to:
  /// **'Review'**
  String get navReview;

  /// No description provided for @navSettings.
  ///
  /// In en, this message translates to:
  /// **'Settings'**
  String get navSettings;

  /// No description provided for @loginTitle.
  ///
  /// In en, this message translates to:
  /// **'Surveyor Sign-In'**
  String get loginTitle;

  /// No description provided for @emailLabel.
  ///
  /// In en, this message translates to:
  /// **'Email Address'**
  String get emailLabel;

  /// No description provided for @passwordLabel.
  ///
  /// In en, this message translates to:
  /// **'Password'**
  String get passwordLabel;

  /// No description provided for @signInButton.
  ///
  /// In en, this message translates to:
  /// **'Sign In'**
  String get signInButton;

  /// No description provided for @signOutButton.
  ///
  /// In en, this message translates to:
  /// **'Sign Out'**
  String get signOutButton;

  /// No description provided for @offlineMode.
  ///
  /// In en, this message translates to:
  /// **'Offline Mode'**
  String get offlineMode;

  /// No description provided for @onlineMode.
  ///
  /// In en, this message translates to:
  /// **'Online'**
  String get onlineMode;

  /// No description provided for @onboardingWelcomeTitle.
  ///
  /// In en, this message translates to:
  /// **'Field Survey System'**
  String get onboardingWelcomeTitle;

  /// No description provided for @appLockTitle.
  ///
  /// In en, this message translates to:
  /// **'App Locked'**
  String get appLockTitle;

  /// No description provided for @appLockSubtitle.
  ///
  /// In en, this message translates to:
  /// **'Enter 6-digit security PIN to unlock'**
  String get appLockSubtitle;

  /// No description provided for @appLockEnterPin.
  ///
  /// In en, this message translates to:
  /// **'Enter Security PIN'**
  String get appLockEnterPin;

  /// No description provided for @assignmentTitle.
  ///
  /// In en, this message translates to:
  /// **'Select Household Assignment'**
  String get assignmentTitle;

  /// No description provided for @assignedWards.
  ///
  /// In en, this message translates to:
  /// **'Assigned Ward Households'**
  String get assignedWards;

  /// No description provided for @startFreeformSurvey.
  ///
  /// In en, this message translates to:
  /// **'Start Free-Form Walk-in Household'**
  String get startFreeformSurvey;

  /// No description provided for @consentReceiptTitle.
  ///
  /// In en, this message translates to:
  /// **'Consent Letter Receipt'**
  String get consentReceiptTitle;

  /// No description provided for @citizenPhoneLabel.
  ///
  /// In en, this message translates to:
  /// **'Citizen Mobile Number (Optional)'**
  String get citizenPhoneLabel;

  /// No description provided for @shareReceiptButton.
  ///
  /// In en, this message translates to:
  /// **'Send Receipt via SMS / WhatsApp'**
  String get shareReceiptButton;

  /// No description provided for @demographicsTitle.
  ///
  /// In en, this message translates to:
  /// **'Respondent Demographics & Issues'**
  String get demographicsTitle;

  /// No description provided for @ageBracketLabel.
  ///
  /// In en, this message translates to:
  /// **'Age Bracket'**
  String get ageBracketLabel;

  /// No description provided for @genderLabel.
  ///
  /// In en, this message translates to:
  /// **'Gender'**
  String get genderLabel;

  /// No description provided for @primaryIssueLabel.
  ///
  /// In en, this message translates to:
  /// **'Primary Civic Concern'**
  String get primaryIssueLabel;

  /// No description provided for @proceedAudioButton.
  ///
  /// In en, this message translates to:
  /// **'Proceed with Audio Interview'**
  String get proceedAudioButton;

  /// No description provided for @proceedFormOnlyButton.
  ///
  /// In en, this message translates to:
  /// **'Submit Structured Survey Only'**
  String get proceedFormOnlyButton;

  /// No description provided for @surveysHubTitle.
  ///
  /// In en, this message translates to:
  /// **'Surveys & Offline Sync'**
  String get surveysHubTitle;

  /// No description provided for @offlineQueueTab.
  ///
  /// In en, this message translates to:
  /// **'Offline Queue'**
  String get offlineQueueTab;

  /// No description provided for @surveyHistoryTab.
  ///
  /// In en, this message translates to:
  /// **'History'**
  String get surveyHistoryTab;

  /// No description provided for @syncAllNow.
  ///
  /// In en, this message translates to:
  /// **'Sync All Now'**
  String get syncAllNow;

  /// No description provided for @surveyDetailTitle.
  ///
  /// In en, this message translates to:
  /// **'Survey Detail'**
  String get surveyDetailTitle;

  /// No description provided for @evidenceIntegrity.
  ///
  /// In en, this message translates to:
  /// **'Evidence Integrity'**
  String get evidenceIntegrity;

  /// No description provided for @processWithdrawalButton.
  ///
  /// In en, this message translates to:
  /// **'Process Citizen Withdrawal Request'**
  String get processWithdrawalButton;

  /// No description provided for @supervisorOversightTitle.
  ///
  /// In en, this message translates to:
  /// **'Supervisor Oversight: AI Classification'**
  String get supervisorOversightTitle;

  /// No description provided for @reviewQueueTitle.
  ///
  /// In en, this message translates to:
  /// **'Supervisor Review Queue'**
  String get reviewQueueTitle;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'hi', 'mr'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'hi':
      return AppLocalizationsHi();
    case 'mr':
      return AppLocalizationsMr();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
