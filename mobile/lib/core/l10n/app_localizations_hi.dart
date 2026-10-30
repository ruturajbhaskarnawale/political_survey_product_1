// ignore: unused_import
import 'package:intl/intl.dart' as intl;

import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Hindi (`hi`).
class AppLocalizationsHi extends AppLocalizations {
  AppLocalizationsHi([String locale = 'hi']) : super(locale);

  @override
  String get appTitle => 'फील्ड सर्वे इंजन';

  @override
  String get selectLanguage => 'सर्वेक्षण भाषा चुनें';

  @override
  String get startHouseholdSurvey => 'नया घरेलू सर्वेक्षण शुरू करें';

  @override
  String get viewOfflineQueue => 'ऑफ़लाइन कतार स्थिति देखें';

  @override
  String get offlineSyncQueue => 'ऑफ़लाइन सिंक कतार';

  @override
  String get emptyQueue => 'स्थानीय ऑफ़लाइन कतार में कोई सर्वेक्षण नहीं है';

  @override
  String get surveyLabel => 'सर्वेक्षण';

  @override
  String get statusLabel => 'स्थिति';

  @override
  String get consentTitle => 'डीपीडीपी सहमति सूचना';

  @override
  String get affirmativeConsent => 'सहमति: सहमत होने के लिए टैप करें';

  @override
  String get declineConsent => 'उत्तरदाता ने सहमति अस्वीकार कर दी';

  @override
  String get preRecordingChecklist => 'रिकॉर्डिंग-पूर्व चेकलिस्ट';

  @override
  String get microphonePermission => 'माइक्रोफ़ोन अनुमति उपलब्ध है';

  @override
  String get locationPermission => 'स्थान और जीपीएस सक्रिय है';

  @override
  String get batterySufficient => 'बैटरी स्तर पर्याप्त है (>15%)';

  @override
  String get storageSufficient => 'संग्रहण स्थान उपलब्ध है (>100MB)';

  @override
  String get proceedToRecording => 'साक्षात्कार रिकॉर्डिंग पर आगे बढ़ें';

  @override
  String get consentError => 'जांच से पहले सहमति रिकॉर्ड अनिवार्य है।';

  @override
  String get recordingInProgress => 'रिकॉर्डिंग जारी है';

  @override
  String get readyToRecord => 'रिकॉर्ड करने के लिए तैयार';

  @override
  String get saveAndEnqueue => 'सर्वेक्षण सहेजें और कतारबद्ध करें';

  @override
  String get surveyEvidence => 'सर्वेक्षण साक्ष्य';

  @override
  String get supervisorReview => 'पर्यवेक्षक समीक्षा';

  @override
  String get relevantIssue => 'प्रासंगिक मुद्दा';

  @override
  String get offTopic => 'अप्रासंगिक';

  @override
  String get uncertain => 'अनिश्चित';

  @override
  String get navHome => 'होम';

  @override
  String get navQueue => 'कतार';

  @override
  String get navEvidence => 'साक्ष्य';

  @override
  String get navReview => 'समीक्षा';

  @override
  String get navSettings => 'सेटिंग्स';

  @override
  String get loginTitle => 'सर्वेक्षक साइन-इन';

  @override
  String get emailLabel => 'ईमेल पता';

  @override
  String get passwordLabel => 'पासवर्ड';

  @override
  String get signInButton => 'साइन इन करें';

  @override
  String get signOutButton => 'साइन आउट';

  @override
  String get offlineMode => 'ऑफ़लाइन मोड';

  @override
  String get onlineMode => 'ऑनलाइन';

  @override
  String get onboardingWelcomeTitle => 'फील्ड सर्वे प्रणाली';

  @override
  String get appLockTitle => 'ऐप लॉक है';

  @override
  String get appLockSubtitle =>
      'अनलॉक करने के लिए 6-अंकों का सुरक्षा पिन दर्ज करें';

  @override
  String get appLockEnterPin => 'सुरक्षा पिन दर्ज करें';

  @override
  String get assignmentTitle => 'घरेलू कार्यभार चुनें';

  @override
  String get assignedWards => 'निर्धारित वार्ड परिवार';

  @override
  String get startFreeformSurvey => 'मुफ्त वॉक-इन सर्वेक्षण शुरू करें';

  @override
  String get consentReceiptTitle => 'सहमति पत्र रसीद';

  @override
  String get citizenPhoneLabel => 'नागरिक मोबाइल नंबर (वैकल्पिक)';

  @override
  String get shareReceiptButton => 'एसएमएस / व्हाट्सएप के माध्यम से रसीद भेजें';

  @override
  String get demographicsTitle => 'जनसांख्यिकी और मुद्दे';

  @override
  String get ageBracketLabel => 'आयु वर्ग';

  @override
  String get genderLabel => 'लिंग';

  @override
  String get primaryIssueLabel => 'प्रमुख नागरिक मुद्दा';

  @override
  String get proceedAudioButton => 'ऑडियो साक्षात्कार के साथ आगे बढ़ें';

  @override
  String get proceedFormOnlyButton => 'केवल संरचित सर्वेक्षण जमा करें';

  @override
  String get surveysHubTitle => 'सर्वेक्षण और ऑफ़लाइन सिंक';

  @override
  String get offlineQueueTab => 'ऑफ़लाइन कतार';

  @override
  String get surveyHistoryTab => 'इतिहास';

  @override
  String get syncAllNow => 'अभी सब सिंक करें';

  @override
  String get surveyDetailTitle => 'सर्वेक्षण विवरण';

  @override
  String get evidenceIntegrity => 'साक्ष्य अखंडता';

  @override
  String get processWithdrawalButton => 'नागरिक संमती वापसी अनुरोध प्रक्रिया';

  @override
  String get supervisorOversightTitle => 'पर्यवेक्षक निरीक्षण: एआई वर्गीकरण';

  @override
  String get reviewQueueTitle => 'पर्यवेक्षक समीक्षा कतार';
}
