import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../config/flavor_config.dart';
import '../security/secure_token_storage.dart';

class ApiClient {
  final Dio dio;
  final SecureTokenStorage tokenStorage;

  ApiClient({Dio? customDio, SecureTokenStorage? customStorage})
    : dio =
          customDio ??
          Dio(
            BaseOptions(
              baseUrl: FlavorConfig.current.apiBaseUrl,
              connectTimeout: const Duration(seconds: 15),
              receiveTimeout: const Duration(seconds: 30),
              headers: {'Content-Type': 'application/json'},
            ),
          ),
      tokenStorage = customStorage ?? SecureTokenStorage() {
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await tokenStorage.getAccessToken();
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          return handler.next(options);
        },
        onError: (DioException error, handler) async {
          // Token refresh logic can be handled here on 401
          return handler.next(error);
        },
      ),
    );
  }

  Future<Map<String, dynamic>?> login({
    required String email,
    required String password,
  }) async {
    try {
      final response = await dio.post(
        '/api/v1/auth/login',
        data: {'email': email, 'password': password},
      );
      if (response.statusCode == 200 || response.statusCode == 201) {
        if (response.data is Map<String, dynamic>) {
          return response.data as Map<String, dynamic>;
        }
      }
    } catch (_) {
      // Returns null on network/connection failure
    }
    return null;
  }

  Future<bool> uploadEvidenceBundle({
    required String surveyId,
    required String evidenceBundleJson,
    required String localAudioPath,
  }) async {
    try {
      final formData = FormData.fromMap({
        'survey_id': surveyId,
        'evidence_bundle': evidenceBundleJson,
        'audio': await MultipartFile.fromFile(
          localAudioPath,
          filename: '$surveyId.wav',
        ),
      });

      final response = await dio.post('/api/v1/surveys/upload', data: formData);
      return response.statusCode == 200 || response.statusCode == 201;
    } catch (_) {
      // Return false on connection failure, triggering retry
      return false;
    }
  }

  Future<List<Map<String, dynamic>>?> getReviewQueue() async {
    try {
      final response = await dio.get('/api/v1/oversight/review-queue');
      if (response.statusCode == 200 && response.data is List) {
        return (response.data as List).cast<Map<String, dynamic>>();
      }
    } catch (_) {
      // Offline or network error
    }
    return null;
  }

  Future<bool> correctClassification({
    required String classificationId,
    required String fieldChanged,
    required dynamic newValue,
    dynamic oldValue,
    required String reason,
  }) async {
    try {
      final response = await dio.post(
        '/api/v1/oversight/review/$classificationId/correct',
        data: {
          'field_changed': fieldChanged,
          'new_value': newValue,
          'old_value': oldValue,
          'reason': reason,
        },
      );
      return response.statusCode == 200 || response.statusCode == 201;
    } catch (_) {
      return false;
    }
  }

  Future<bool> withdrawConsent({
    required String surveyId,
    String? reason,
  }) async {
    try {
      final response = await dio.post(
        '/api/v1/surveys/$surveyId/withdraw',
        data: {'reason': reason ?? 'DPDP Consent Withdrawal'},
      );
      return response.statusCode == 200 || response.statusCode == 201;
    } catch (_) {
      return false;
    }
  }

  Future<bool> syncAuditEvents(List<Map<String, dynamic>> events) async {
    try {
      final response = await dio.post(
        '/api/v1/integrity/audit-events',
        data: {'events': events},
      );
      return response.statusCode == 200 || response.statusCode == 201;
    } catch (_) {
      return false;
    }
  }

  Future<bool> syncAccessLogs(List<Map<String, dynamic>> logs) async {
    try {
      final response = await dio.post(
        '/api/v1/integrity/access-logs',
        data: {'logs': logs},
      );
      return response.statusCode == 200 || response.statusCode == 201;
    } catch (_) {
      return false;
    }
  }
}

final apiClientProvider = Provider<ApiClient>((ref) {
  return ApiClient();
});
