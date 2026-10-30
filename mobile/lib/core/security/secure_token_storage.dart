import 'dart:convert';
import 'package:crypto/crypto.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../../features/auth/domain/auth_models.dart';

class SecureTokenStorage {
  final FlutterSecureStorage _storage;

  SecureTokenStorage([FlutterSecureStorage? storage])
    : _storage = storage ?? const FlutterSecureStorage();

  static const _keyAccessToken = 'auth_access_token';
  static const _keyRefreshToken = 'auth_refresh_token';
  static const _keyTenantId = 'auth_tenant_id';
  static const _keyUserId = 'auth_user_id';
  static const _keyRole = 'auth_user_role';
  static const _keyName = 'auth_user_name';
  static const _keyEmail = 'auth_user_email';
  static const _keyCampaignId = 'auth_campaign_id';
  static const _keyLastAuthTime = 'auth_last_auth_timestamp';

  static const _keyHashedPin = 'auth_app_lock_pin_hash';
  static const _keyOnboardingCompleted = 'sys_onboarding_completed';
  static const _keyLastActiveTime = 'sys_last_active_timestamp';

  Future<void> saveAuthSession({
    required String accessToken,
    required String refreshToken,
    required String tenantId,
    required String userId,
    required String role,
    String? name,
    String? email,
    String? campaignId,
  }) async {
    await _storage.write(key: _keyAccessToken, value: accessToken);
    await _storage.write(key: _keyRefreshToken, value: refreshToken);
    await _storage.write(key: _keyTenantId, value: tenantId);
    await _storage.write(key: _keyUserId, value: userId);
    await _storage.write(key: _keyRole, value: role);
    if (name != null) await _storage.write(key: _keyName, value: name);
    if (email != null) await _storage.write(key: _keyEmail, value: email);
    if (campaignId != null) {
      await _storage.write(key: _keyCampaignId, value: campaignId);
    }
    await _storage.write(
      key: _keyLastAuthTime,
      value: DateTime.now().toUtc().toIso8601String(),
    );
  }

  Future<String?> getAccessToken() => _storage.read(key: _keyAccessToken);
  Future<String?> getRefreshToken() => _storage.read(key: _keyRefreshToken);
  Future<String?> getTenantId() => _storage.read(key: _keyTenantId);
  Future<String?> getUserId() => _storage.read(key: _keyUserId);
  Future<String?> getRole() => _storage.read(key: _keyRole);
  Future<String?> getName() => _storage.read(key: _keyName);
  Future<String?> getEmail() => _storage.read(key: _keyEmail);
  Future<String?> getCampaignId() => _storage.read(key: _keyCampaignId);
  Future<DateTime?> getLastAuthTime() async {
    final str = await _storage.read(key: _keyLastAuthTime);
    if (str == null) return null;
    return DateTime.tryParse(str);
  }

  Future<AuthUser?> restoreUser({
    Duration maxOffline = const Duration(hours: 72),
  }) async {
    final token = await getAccessToken();
    if (token == null || token.isEmpty) return null;

    final lastAuth = await getLastAuthTime();
    if (lastAuth != null &&
        DateTime.now().toUtc().difference(lastAuth) > maxOffline) {
      // Offline session expired
      await clearSession();
      return null;
    }

    final userId = await getUserId();
    final roleStr = await getRole();
    final tenantId = await getTenantId();
    if (userId == null || roleStr == null || tenantId == null) return null;

    final role = UserRole.values.firstWhere(
      (r) => r.name.toLowerCase() == roleStr.toLowerCase(),
      orElse: () => UserRole.surveyor,
    );

    return AuthUser(
      id: userId,
      name: await getName() ?? 'Field Surveyor',
      email: await getEmail() ?? '',
      role: role,
      tenantId: tenantId,
      campaignId: await getCampaignId() ?? 'camp-default-1',
    );
  }

  Future<void> clearSession() async {
    await _storage.delete(key: _keyAccessToken);
    await _storage.delete(key: _keyRefreshToken);
    await _storage.delete(key: _keyTenantId);
    await _storage.delete(key: _keyUserId);
    await _storage.delete(key: _keyRole);
    await _storage.delete(key: _keyName);
    await _storage.delete(key: _keyEmail);
    await _storage.delete(key: _keyCampaignId);
    await _storage.delete(key: _keyLastAuthTime);
  }

  String _hashPin(String pin) {
    const salt = 'field_survey_secure_pin_salt_v1';
    final bytes = utf8.encode('$salt:$pin');
    return sha256.convert(bytes).toString();
  }

  Future<void> savePin(String pin) async {
    final hashed = _hashPin(pin);
    await _storage.write(key: _keyHashedPin, value: hashed);
  }

  Future<bool> verifyPin(String pin) async {
    final storedHash = await _storage.read(key: _keyHashedPin);
    if (storedHash == null) return false;
    return storedHash == _hashPin(pin);
  }

  Future<bool> hasPin() async {
    final storedHash = await _storage.read(key: _keyHashedPin);
    return storedHash != null && storedHash.isNotEmpty;
  }

  Future<bool> hasCompletedOnboarding() async {
    final val = await _storage.read(key: _keyOnboardingCompleted);
    return val == 'true';
  }

  Future<void> setCompletedOnboarding(bool completed) async {
    await _storage.write(
      key: _keyOnboardingCompleted,
      value: completed ? 'true' : 'false',
    );
  }

  Future<void> updateLastActiveTime() async {
    await _storage.write(
      key: _keyLastActiveTime,
      value: DateTime.now().toUtc().toIso8601String(),
    );
  }

  Future<DateTime?> getLastActiveTime() async {
    final val = await _storage.read(key: _keyLastActiveTime);
    if (val == null) return null;
    return DateTime.tryParse(val);
  }
}
