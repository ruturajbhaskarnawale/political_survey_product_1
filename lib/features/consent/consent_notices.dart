class ConsentNotice {
  final String version;
  final String languageCode;
  final String title;
  final String purposeText;
  final String dataCollectedText;
  final String retentionText;
  final String withdrawalText;
  final String dpoContactText;

  const ConsentNotice({
    required this.version,
    required this.languageCode,
    required this.title,
    required this.purposeText,
    required this.dataCollectedText,
    required this.retentionText,
    required this.withdrawalText,
    required this.dpoContactText,
  });

  static const String currentVersion = 'v2025.1';

  static final Map<String, ConsentNotice> notices = {
    'en': const ConsentNotice(
      version: currentVersion,
      languageCode: 'en',
      title: 'Field Survey Consent Notice',
      purposeText: 'Purpose: Collecting citizen opinions regarding local civic facilities, public infrastructure, and governance.',
      dataCollectedText: 'Data Collected: Voice recording, approximate location, and stated civic issues.',
      retentionText: 'Retention: Audio stored for 30 days; anonymized transcripts retained for 180 days per policy.',
      withdrawalText: 'Right to Withdraw: You may withdraw consent at any time, which purges your audio and data.',
      dpoContactText: 'Contact: dpo@fieldsurvey.internal for data grievance redressal under DPDP Act 2023.',
    ),
    'hi': const ConsentNotice(
      version: currentVersion,
      languageCode: 'hi',
      title: 'क्षेत्र सर्वेक्षण सहमति सूचना',
      purposeText: 'उद्देश्य: स्थानीय नागरिक सुविधाओं, बुनियादी ढांचे और शासन पर नागरिकों की राय एकत्र करना।',
      dataCollectedText: 'एकत्रित डेटा: आवाज रिकॉर्डिंग, अनुमानित स्थान और व्यक्त किए गए सार्वजनिक मुद्दे।',
      retentionText: 'डेटा प्रतिधारण: ऑडियो 30 दिनों के लिए और विश्लेषण 180 दिनों के लिए सुरक्षित रखा जाएगा।',
      withdrawalText: 'सहमति वापस लेने का अधिकार: आप कभी भी अपनी सहमति वापस ले सकते हैं, जिससे आपकी रिकॉर्डिंग हटा दी जाएगी।',
      dpoContactText: 'संपर्क: डीपीओ dpo@fieldsurvey.internal (डीपीडीपी अधिनियम 2023 के तहत)।',
    ),
    'mr': const ConsentNotice(
      version: currentVersion,
      languageCode: 'mr',
      title: 'क्षेत्र सर्वेक्षण संमती सूचना',
      purposeText: 'उद्देश: स्थानिक नागरी सुविधा, सार्वजनिक पायाभूत सुविधा आणि प्रशासनाबाबत नागरिकांचे मत जाणून घेणे.',
      dataCollectedText: 'गोळा केलेला डेटा: आवाजाचे रेकॉर्डिंग, अंदाजे स्थान आणि मांडलेले नागरी प्रश्न.',
      retentionText: 'डेटा साठवण: ऑडिओ ३० दिवसांसाठी आणि विश्लेषित माहिती १८० दिवसांसाठी ठेवली जाईल.',
      withdrawalText: 'संमती मागे घेण्याचा अधिकार: आपण कोणत्याही वेळी संमती मागे घेऊ शकता, त्यानंतर ऑडिओ पूर्णपणे हटवला जाईल.',
      dpoContactText: 'संपर्क: डेटा संरक्षण अधिकारी dpo@fieldsurvey.internal (डीपीडीपी कायदा २०२३).',
    ),
  };

  static ConsentNotice getNotice(String languageCode) {
    return notices[languageCode] ?? notices['en']!;
  }
}

