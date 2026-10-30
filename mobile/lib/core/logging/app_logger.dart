import 'dart:convert';

import 'package:flutter/foundation.dart';

enum LogLevel { debug, info, warning, error }

class AppLogger {
  static final RegExp _audioPathRegex = RegExp(
    r'(/[^\s]+\.(wav|m4a|mp3|aac))',
    caseSensitive: false,
  );
  static final RegExp _latLngRegex = RegExp(
    r'([-+]?\d{1,2}\.\d+),\s*([-+]?\d{1,3}\.\d+)',
  );
  static final RegExp _jwtRegex = RegExp(
    r'eyJ[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+',
  );

  static String redact(String message) {
    var redacted = message;
    redacted = redacted.replaceAll(_audioPathRegex, '[AUDIO_PATH_REDACTED]');
    redacted = redacted.replaceAll(_latLngRegex, '[GPS_COORDINATES_REDACTED]');
    redacted = redacted.replaceAll(_jwtRegex, '[TOKEN_REDACTED]');
    return redacted;
  }

  static void log(
    LogLevel level,
    String tag,
    String message, [
    Object? error,
    StackTrace? stackTrace,
  ]) {
    final cleanMessage = redact(message);
    final logPayload = {
      'timestamp': DateTime.now().toUtc().toIso8601String(),
      'level': level.name.toUpperCase(),
      'tag': tag,
      'message': cleanMessage,
      if (error != null) 'error': error.toString(),
    };

    final formatted = jsonEncode(logPayload);
    debugPrint('[$tag] ${level.name.toUpperCase()}: $cleanMessage');
    if (error != null) debugPrint('Error: $error');
    if (stackTrace != null) debugPrint(stackTrace.toString());
    if (!kDebugMode) {
      // In production, stream to persistent log or telemetry buffer
      debugPrint(formatted);
    }
  }

  static void d(String tag, String message) =>
      log(LogLevel.debug, tag, message);
  static void i(String tag, String message) => log(LogLevel.info, tag, message);
  static void w(String tag, String message, [Object? error]) =>
      log(LogLevel.warning, tag, message, error);
  static void e(
    String tag,
    String message, [
    Object? error,
    StackTrace? stackTrace,
  ]) => log(LogLevel.error, tag, message, error, stackTrace);
}
