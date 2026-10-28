import 'package:dio/dio.dart';
import '../config/flavor_config.dart';
import '../security/secure_token_storage.dart';

class ApiClient {
  final Dio dio;
  final SecureTokenStorage tokenStorage;

  ApiClient({Dio? customDio, SecureTokenStorage? customStorage})
      : dio = customDio ??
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
}

