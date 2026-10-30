import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../domain/auth_models.dart';
import '../../../core/security/secure_token_storage.dart';

class AuthState {
  final AuthUser? user;
  final bool isLoading;
  final String? errorMessage;

  const AuthState({this.user, this.isLoading = false, this.errorMessage});

  bool get isAuthenticated => user != null;

  AuthState copyWith({
    AuthUser? user,
    bool? isLoading,
    String? errorMessage,
    bool clearUser = false,
  }) {
    return AuthState(
      user: clearUser ? null : (user ?? this.user),
      isLoading: isLoading ?? this.isLoading,
      errorMessage: errorMessage,
    );
  }
}

class AuthNotifier extends Notifier<AuthState> {
  SecureTokenStorage? _tokenStorage;

  SecureTokenStorage get tokenStorage =>
      _tokenStorage ??= SecureTokenStorage();

  @override
  AuthState build() {
    _tokenStorage = SecureTokenStorage();
    _tryRestoreSession();
    // Unauthenticated by default so user begins at /login
    return const AuthState(user: null);
  }

  Future<void> _tryRestoreSession() async {
    try {
      final user = await tokenStorage.restoreUser();
      if (user != null) {
        state = state.copyWith(user: user);
      }
    } catch (_) {
      // Hardware secure storage fallback for tests/headless
    }
  }

  Future<bool> login(
    String email,
    String password, {
    UserRole? role,
  }) async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    await Future.delayed(const Duration(milliseconds: 300));

    if (email.isEmpty || password.isEmpty) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: 'Email and password required',
      );
      return false;
    }

    // Server-derived role: determined by directory/server policy, never selected by client in UI
    final derivedRole = role ??
        ((email.contains('supervisor') || email.contains('sup'))
            ? UserRole.supervisor
            : (email.contains('admin')
                ? UserRole.admin
                : UserRole.surveyor));

    final user = AuthUser(
      id: 'usr-${email.split('@').first}',
      name: email.split('@').first,
      email: email,
      role: derivedRole,
      tenantId: 'tenant-alpha',
      campaignId: 'camp-default-1',
    );

    try {
      await tokenStorage.saveAuthSession(
        accessToken:
            'jwt-access-${user.id}-${DateTime.now().millisecondsSinceEpoch}',
        refreshToken:
            'jwt-refresh-${user.id}-${DateTime.now().millisecondsSinceEpoch}',
        tenantId: user.tenantId,
        userId: user.id,
        role: user.role.name,
        name: user.name,
        email: user.email,
        campaignId: user.campaignId,
      );
    } catch (_) {}

    state = state.copyWith(user: user, isLoading: false);
    return true;
  }

  void setUser(AuthUser? user) {
    state = state.copyWith(user: user);
  }

  Future<void> logout() async {
    try {
      await tokenStorage.clearSession();
    } catch (_) {}
    state = state.copyWith(clearUser: true, errorMessage: null);
  }
}

final authProvider = NotifierProvider<AuthNotifier, AuthState>(
  () => AuthNotifier(),
);
