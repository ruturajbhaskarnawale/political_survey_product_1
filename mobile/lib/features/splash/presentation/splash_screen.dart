import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/security/secure_token_storage.dart';
import '../../auth/presentation/auth_notifier.dart';
import '../../auth/presentation/app_lock_notifier.dart';

class SplashScreen extends ConsumerStatefulWidget {
  const SplashScreen({super.key});

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen> {
  String _statusMessage = 'Initializing secure storage...';
  bool _hasError = false;

  @override
  void initState() {
    super.initState();
    _initializeApp();
  }

  Future<void> _initializeApp() async {
    setState(() {
      _hasError = false;
      _statusMessage = 'Initializing secure storage...';
    });

    try {
      await Future.delayed(const Duration(milliseconds: 600));
      if (!mounted) return;

      final tokenStorage = SecureTokenStorage();

      // 1. Check Onboarding status
      final hasCompletedOnboarding = await tokenStorage.hasCompletedOnboarding();
      if (!hasCompletedOnboarding) {
        if (mounted) context.go('/onboarding');
        return;
      }

      // 2. Check Authentication session
      final user = await tokenStorage.restoreUser();
      if (user == null) {
        if (mounted) context.go('/login');
        return;
      }

      // Restore user to Riverpod state
      ref.read(authProvider.notifier).setUser(user);

      // 3. Check App Lock status (5-minute inactivity rule)
      final lockNotifier = ref.read(appLockProvider.notifier);
      final isLocked = await lockNotifier.checkInactivityLock();

      if (isLocked) {
        if (mounted) context.go('/lock');
        return;
      }

      // 4. Session valid and unlocked -> Navigate to Home
      if (mounted) {
        context.go('/');
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _hasError = true;
          _statusMessage = 'Initialization failed. Tap to retry.';
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9F9F7),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 32.0, vertical: 24.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Spacer(flex: 3),
              // App Crest / Shield Icon
              Container(
                width: 96,
                height: 96,
                decoration: BoxDecoration(
                  color: const Color(0xFF1B365D),
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: const Color(0xFF1B365D).withAlpha(51),
                      blurRadius: 16,
                      offset: const Offset(0, 6),
                    ),
                  ],
                ),
                child: const Icon(
                  Icons.shield_outlined,
                  size: 52,
                  color: Colors.white,
                ),
              ),
              const SizedBox(height: 24),
              const Text(
                'Field Survey Engine',
                style: TextStyle(
                  fontSize: 24,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF1B365D),
                  letterSpacing: -0.5,
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Statutory Demographic & Civic Capture',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                  color: Color(0xFF555555),
                ),
              ),
              const Spacer(flex: 2),
              if (_hasError) ...[
                const Icon(Icons.error_outline, size: 40, color: Color(0xFFC53030)),
                const SizedBox(height: 12),
                Text(
                  _statusMessage,
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 14, color: Color(0xFFC53030)),
                ),
                const SizedBox(height: 16),
                ElevatedButton(
                  onPressed: _initializeApp,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF1B365D),
                    foregroundColor: Colors.white,
                  ),
                  child: const Text('Retry Startup'),
                ),
              ] else ...[
                const SizedBox(
                  width: 28,
                  height: 28,
                  child: CircularProgressIndicator(
                    strokeWidth: 2.5,
                    valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF1B365D)),
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  _statusMessage,
                  style: const TextStyle(
                    fontSize: 13,
                    color: Color(0xFF777777),
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
              const Spacer(flex: 3),
              const Text(
                'v1.0.0+1 (Production Encrypted)',
                style: TextStyle(
                  fontSize: 12,
                  color: Color(0xFFAAAAAA),
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
