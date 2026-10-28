import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class SecureTokenStorage {
  final FlutterSecureStorage _storage;

  SecureTokenStorage([FlutterSecureStorage? storage])
      : _storage = storage ?? const FlutterSecureStorage();

  static const _keyAccessToken = 'auth_access_token';
  static const _keyRefreshToken = 'auth_refresh_token';
  static const _keyTenantId = 'auth_tenant_id';
  static const _keyUserId = 'auth_user_id';
  static const _keyRole = 'auth_user_role';

  Future<void> saveAuthSession({
    required String accessToken,
    required String refreshToken,
    required String tenantId,
    required String userId,
    required String role,
  }) async {
    await _storage.write(key: _keyAccessToken, value: accessToken);
    await _storage.write(key: _keyRefreshToken, value: refreshToken);
    await _storage.write(key: _keyTenantId, value: tenantId);
    await _storage.write(key: _keyUserId, value: userId);
    await _storage.write(key: _keyRole, value: role);
  }

  Future<String?> getAccessToken() => _storage.read(key: _keyAccessToken);
  Future<String?> getRefreshToken() => _storage.read(key: _keyRefreshToken);
  Future<String?> getTenantId() => _storage.read(key: _keyTenantId);
  Future<String?> getUserId() => _storage.read(key: _keyUserId);
  Future<String?> getRole() => _storage.read(key: _keyRole);

  Future<void> clearSession() async {
    await _storage.delete(key: _keyAccessToken);
    await _storage.delete(key: _keyRefreshToken);
    await _storage.delete(key: _keyTenantId);
    await _storage.delete(key: _keyUserId);
    await _storage.delete(key: _keyRole);
  }
}

