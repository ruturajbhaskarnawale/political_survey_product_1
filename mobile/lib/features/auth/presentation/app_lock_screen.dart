import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'auth_notifier.dart';
import 'app_lock_notifier.dart';

class AppLockScreen extends ConsumerStatefulWidget {
  const AppLockScreen({super.key});

  @override
  ConsumerState<AppLockScreen> createState() => _AppLockScreenState();
}

class _AppLockScreenState extends ConsumerState<AppLockScreen> {
  String _enteredPin = '';

  void _onDigitPressed(String digit) {
    if (_enteredPin.length < 6) {
      setState(() {
        _enteredPin += digit;
      });

      if (_enteredPin.length == 6) {
        _submitPin(_enteredPin);
      }
    }
  }

  void _onDeletePressed() {
    if (_enteredPin.isNotEmpty) {
      setState(() {
        _enteredPin = _enteredPin.substring(0, _enteredPin.length - 1);
      });
    }
  }

  Future<void> _submitPin(String pin) async {
    final notifier = ref.read(appLockProvider.notifier);
    final success = await notifier.unlockWithPin(pin);
    if (success) {
      if (mounted) {
        try {
          if (context.canPop()) {
            context.pop();
          } else {
            context.go('/');
          }
        } catch (_) {
          if (Navigator.canPop(context)) {
            Navigator.pop(context);
          }
        }
      }
    } else {
      if (mounted) {
        setState(() {
          _enteredPin = '';
        });
      }
    }
  }

  Future<void> _onBiometricPressed() async {
    final notifier = ref.read(appLockProvider.notifier);
    final success = await notifier.unlockWithBiometrics();
    if (success) {
      if (mounted) {
        try {
          if (context.canPop()) {
            context.pop();
          } else {
            context.go('/');
          }
        } catch (_) {
          if (Navigator.canPop(context)) {
            Navigator.pop(context);
          }
        }
      }
    }
  }

  Future<void> _onEmergencySignOutPressed() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Emergency Sign Out?'),
        content: const Text(
          'Signing out will clear this session. Ensure you have network connectivity to sign in again.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFC53030),
              foregroundColor: Colors.white,
            ),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: const Text('Sign Out'),
          ),
        ],
      ),
    );

    if (confirmed == true && mounted) {
      await ref.read(authProvider.notifier).logout();
      ref.read(appLockProvider.notifier).reset();
      if (mounted) {
        context.go('/login');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);
    final lockState = ref.watch(appLockProvider);
    final user = authState.user;
    final userName = user?.name ?? 'Field Surveyor';
    final userRole = user?.role.name.toUpperCase() ?? 'SURVEYOR';

    return Scaffold(
      backgroundColor: const Color(0xFFF9F9F7),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 16.0),
          child: Column(
            children: [
              const SizedBox(height: 16),
              // Lock icon badge
              Container(
                width: 64,
                height: 64,
                decoration: BoxDecoration(
                  color: const Color(0xFF1B365D).withAlpha(20),
                  shape: BoxShape.circle,
                ),
                child: const Icon(
                  Icons.lock_outline,
                  size: 32,
                  color: Color(0xFF1B365D),
                ),
              ),
              const SizedBox(height: 12),
              const Text(
                'Enter App PIN',
                style: TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w700,
                  color: Color(0xFF1B365D),
                ),
              ),
              const SizedBox(height: 4),
              Text(
                '$userName ($userRole)',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                  color: Color(0xFF666666),
                ),
              ),
              const SizedBox(height: 24),
              // Masked dots (6)
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(6, (index) {
                  final isFilled = index < _enteredPin.length;
                  return Container(
                    margin: const EdgeInsets.symmetric(horizontal: 8.0),
                    width: 16,
                    height: 16,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: isFilled
                          ? const Color(0xFF1B365D)
                          : const Color(0xFFD6D5CE),
                      border: Border.all(
                        color: isFilled
                            ? const Color(0xFF1B365D)
                            : const Color(0xFFAAAAAA),
                        width: 1.5,
                      ),
                    ),
                  );
                }),
              ),
              const SizedBox(height: 16),
              // Error feedback banner
              if (lockState.errorMessage != null)
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 14,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFFF5F5),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: const Color(0xFFFEB2B2)),
                  ),
                  child: Text(
                    lockState.errorMessage!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: Color(0xFFC53030),
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              const Spacer(),
              // Numeric Keypad (3x4 grid)
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16.0),
                child: Column(
                  children: [
                    _buildKeypadRow(['1', '2', '3']),
                    const SizedBox(height: 12),
                    _buildKeypadRow(['4', '5', '6']),
                    const SizedBox(height: 12),
                    _buildKeypadRow(['7', '8', '9']),
                    const SizedBox(height: 12),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                      children: [
                        _buildActionButton(
                          icon: Icons.fingerprint,
                          onPressed: _onBiometricPressed,
                          semanticLabel: 'Biometric Unlock',
                        ),
                        _buildDigitButton('0'),
                        _buildActionButton(
                          icon: Icons.backspace_outlined,
                          onPressed: _onDeletePressed,
                          semanticLabel: 'Delete last digit',
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const Spacer(),
              // Emergency Sign Out
              TextButton(
                onPressed: _onEmergencySignOutPressed,
                child: const Text(
                  'Emergency Sign Out',
                  style: TextStyle(
                    color: Color(0xFF888888),
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              const SizedBox(height: 8),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildKeypadRow(List<String> digits) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
      children: digits.map((d) => _buildDigitButton(d)).toList(),
    );
  }

  Widget _buildDigitButton(String digit) {
    return SizedBox(
      width: 72,
      height: 56,
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        elevation: 0.5,
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: () => _onDigitPressed(digit),
          child: Center(
            child: Text(
              digit,
              style: const TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w600,
                color: Color(0xFF1B365D),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildActionButton({
    required IconData icon,
    required VoidCallback onPressed,
    required String semanticLabel,
  }) {
    return SizedBox(
      width: 72,
      height: 56,
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(12),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: onPressed,
          child: Center(
            child: Icon(
              icon,
              size: 26,
              color: const Color(0xFF1B365D),
              semanticLabel: semanticLabel,
            ),
          ),
        ),
      ),
    );
  }
}
