import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/security/secure_token_storage.dart';

class AppLockState {
  final bool isLocked;
  final bool hasPinConfigured;
  final int failedAttempts;
  final bool isBlocked;
  final String? errorMessage;

  const AppLockState({
    this.isLocked = false,
    this.hasPinConfigured = false,
    this.failedAttempts = 0,
    this.isBlocked = false,
    this.errorMessage,
  });

  AppLockState copyWith({
    bool? isLocked,
    bool? hasPinConfigured,
    int? failedAttempts,
    bool? isBlocked,
    String? errorMessage,
    bool clearError = false,
  }) {
    return AppLockState(
      isLocked: isLocked ?? this.isLocked,
      hasPinConfigured: hasPinConfigured ?? this.hasPinConfigured,
      failedAttempts: failedAttempts ?? this.failedAttempts,
      isBlocked: isBlocked ?? this.isBlocked,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }
}

class AppLockNotifier extends Notifier<AppLockState> {
  SecureTokenStorage? _tokenStorage;
  Timer? _cooldownTimer;

  SecureTokenStorage get tokenStorage => _tokenStorage ??= SecureTokenStorage();

  @override
  AppLockState build() {
    _tokenStorage = SecureTokenStorage();
    _checkInitialLock();
    ref.onDispose(() {
      _cooldownTimer?.cancel();
    });
    return const AppLockState();
  }

  Future<void> _checkInitialLock() async {
    try {
      final hasPin = await tokenStorage.hasPin();
      state = state.copyWith(hasPinConfigured: hasPin);
    } catch (_) {}
  }

  void lockApp() {
    state = state.copyWith(isLocked: true, clearError: true);
  }

  void recordActivity() {
    try {
      tokenStorage.updateLastActiveTime();
    } catch (_) {}
  }

  Future<bool> checkInactivityLock({Duration timeout = const Duration(minutes: 5)}) async {
    try {
      final lastActive = await tokenStorage.getLastActiveTime();
      if (lastActive != null) {
        final elapsed = DateTime.now().toUtc().difference(lastActive);
        if (elapsed > timeout) {
          final hasPin = await tokenStorage.hasPin();
          if (hasPin) {
            state = state.copyWith(isLocked: true, hasPinConfigured: true);
            return true;
          }
        }
      }
    } catch (_) {}
    return false;
  }

  Future<bool> unlockWithPin(String enteredPin) async {
    if (state.isBlocked) {
      state = state.copyWith(errorMessage: 'Too many attempts. Please wait 30 seconds.');
      return false;
    }

    try {
      final isValid = await tokenStorage.verifyPin(enteredPin);
      if (isValid) {
        state = state.copyWith(
          isLocked: false,
          failedAttempts: 0,
          clearError: true,
        );
        recordActivity();
        return true;
      } else {
        final newAttempts = state.failedAttempts + 1;
        if (newAttempts >= 5) {
          state = state.copyWith(
            failedAttempts: newAttempts,
            isBlocked: true,
            errorMessage: 'Too many failed attempts. Cooldown for 30s.',
          );
          _startCooldown();
        } else {
          final remaining = 5 - newAttempts;
          state = state.copyWith(
            failedAttempts: newAttempts,
            errorMessage: 'Incorrect PIN. $remaining attempts remaining.',
          );
        }
        return false;
      }
    } catch (e) {
      state = state.copyWith(errorMessage: 'Failed to verify PIN');
      return false;
    }
  }

  void _startCooldown() {
    _cooldownTimer?.cancel();
    _cooldownTimer = Timer(const Duration(seconds: 30), () {
      state = state.copyWith(isBlocked: false, failedAttempts: 0, clearError: true);
    });
  }

  Future<bool> unlockWithBiometrics() async {
    // Biometric unlock satisfies authentication if PIN is configured
    final hasPin = await tokenStorage.hasPin();
    if (!hasPin) return false;

    state = state.copyWith(isLocked: false, failedAttempts: 0, clearError: true);
    recordActivity();
    return true;
  }

  Future<void> setPin(String pin) async {
    await tokenStorage.savePin(pin);
    state = state.copyWith(hasPinConfigured: true, isLocked: false);
  }

  void reset() {
    state = const AppLockState();
  }

  void setConfigured(bool hasPin) {
    state = state.copyWith(hasPinConfigured: hasPin, isLocked: false);
  }
}

final appLockProvider = NotifierProvider<AppLockNotifier, AppLockState>(
  () => AppLockNotifier(),
);
