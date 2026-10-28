import 'package:crypto/crypto.dart';

class GPSSample {
  final double lat;
  final double lng;
  final double accuracyM;
  final bool isMock;
  final DateTime timestamp;

  const GPSSample({
    required this.lat,
    required this.lng,
    required this.accuracyM,
    required this.isMock,
    required this.timestamp,
  });

  Map<String, dynamic> toJson() => {
        'lat': lat,
        'lng': lng,
        'accuracy_m': accuracyM,
        'is_mock': isMock,
        'timestamp': timestamp.toIso8601String(),
      };
}

class EvidenceBundle {
  final String audioSha256;
  final List<GPSSample> gpsSamples;
  final Map<String, dynamic> deviceTelemetry;
  final List<Map<String, dynamic>> sessionEvents;

  const EvidenceBundle({
    required this.audioSha256,
    required this.gpsSamples,
    required this.deviceTelemetry,
    required this.sessionEvents,
  });

  Map<String, dynamic> toJson() => {
        'audio_sha256': audioSha256,
        'gps_samples': gpsSamples.map((e) => e.toJson()).toList(),
        'device_telemetry': deviceTelemetry,
        'session_events': sessionEvents,
      };

  static String computeSha256(List<int> bytes) {
    return sha256.convert(bytes).toString();
  }
}
