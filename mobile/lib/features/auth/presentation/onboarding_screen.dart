import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/security/secure_token_storage.dart';
import 'app_lock_notifier.dart';

class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final PageController _pageController = PageController();
  int _currentPage = 0;

  // PIN setup state
  String _initialPin = '';
  String _confirmPin = '';
  bool _isConfirming = false;
  String? _pinError;

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  void _nextPage() {
    if (_currentPage < 2) {
      _pageController.nextPage(
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeInOut,
      );
    }
  }

  void _onDigitPressed(String digit) {
    setState(() {
      _pinError = null;
      if (!_isConfirming) {
        if (_initialPin.length < 6) {
          _initialPin += digit;
          if (_initialPin.length == 6) {
            _isConfirming = true;
          }
        }
      } else {
        if (_confirmPin.length < 6) {
          _confirmPin += digit;
          if (_confirmPin.length == 6) {
            _finalizePin();
          }
        }
      }
    });
  }

  void _onDeletePressed() {
    setState(() {
      _pinError = null;
      if (_isConfirming) {
        if (_confirmPin.isNotEmpty) {
          _confirmPin = _confirmPin.substring(0, _confirmPin.length - 1);
        } else {
          _isConfirming = false;
        }
      } else {
        if (_initialPin.isNotEmpty) {
          _initialPin = _initialPin.substring(0, _initialPin.length - 1);
        }
      }
    });
  }

  Future<void> _finalizePin() async {
    if (_initialPin != _confirmPin) {
      setState(() {
        _pinError = 'PINs do not match. Please try again.';
        _initialPin = '';
        _confirmPin = '';
        _isConfirming = false;
      });
      return;
    }

    try {
      final tokenStorage = SecureTokenStorage();
      await tokenStorage.savePin(_initialPin);
      await tokenStorage.setCompletedOnboarding(true);

      ref.read(appLockProvider.notifier).setConfigured(true);

      if (mounted) {
        context.go('/login');
      }
    } catch (e) {
      setState(() {
        _pinError = 'Failed to save PIN. Please retry.';
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9F9F7),
      body: SafeArea(
        child: Column(
          children: [
            // Top page indicators
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 16.0),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(3, (index) {
                  final isActive = index == _currentPage;
                  return AnimatedContainer(
                    duration: const Duration(milliseconds: 250),
                    margin: const EdgeInsets.symmetric(horizontal: 4.0),
                    width: isActive ? 28.0 : 8.0,
                    height: 8.0,
                    decoration: BoxDecoration(
                      color: isActive ? const Color(0xFF1B365D) : const Color(0xFFD6D5CE),
                      borderRadius: BorderRadius.circular(4.0),
                    ),
                  );
                }),
              ),
            ),
            Expanded(
              child: PageView(
                controller: _pageController,
                physics: const NeverScrollableScrollPhysics(),
                onPageChanged: (page) => setState(() => _currentPage = page),
                children: [
                  _buildWelcomePage(),
                  _buildPermissionsPage(),
                  _buildPinSetupPage(),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildWelcomePage() {
    return Padding(
      padding: const EdgeInsets.all(28.0),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 88,
            height: 88,
            decoration: BoxDecoration(
              color: const Color(0xFF1B365D).withAlpha(20),
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.verified_user_outlined, size: 48, color: Color(0xFF1B365D)),
          ),
          const SizedBox(height: 24),
          const Text(
            'Field Survey Engine',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.w700,
              color: Color(0xFF1B365D),
            ),
          ),
          const SizedBox(height: 12),
          const Text(
            'Authorized enumerator platform for offline-resilient, tamper-evident demographic and civic surveys.',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 14, height: 1.5, color: Color(0xFF555555)),
          ),
          const Spacer(),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1B365D),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: _nextPage,
              child: const Text('Next: Permissions & Privacy', style: TextStyle(fontWeight: FontWeight.w600)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPermissionsPage() {
    return Padding(
      padding: const EdgeInsets.all(28.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Operational Permissions',
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w700,
              color: Color(0xFF1B365D),
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'The following capabilities are required to conduct statutory field surveys:',
            style: TextStyle(fontSize: 14, color: Color(0xFF666666)),
          ),
          const SizedBox(height: 24),
          _buildPermissionItem(
            icon: Icons.mic_outlined,
            title: 'Microphone Access',
            desc: 'Records resident interview audio only after affirmative DPDP consent is captured.',
          ),
          const SizedBox(height: 16),
          _buildPermissionItem(
            icon: Icons.location_on_outlined,
            title: 'Precise Location (GPS)',
            desc: 'Verifies territorial assignment compliance and flags mock location spoofing.',
          ),
          const SizedBox(height: 16),
          _buildPermissionItem(
            icon: Icons.security_outlined,
            title: 'Encrypted Local Storage',
            desc: 'Guarantees surveys remain securely encrypted on-device during offline field work.',
          ),
          const Spacer(),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: const Color(0xFF1B365D),
                foregroundColor: Colors.white,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: _nextPage,
              child: const Text('Next: Set Security PIN', style: TextStyle(fontWeight: FontWeight.w600)),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPermissionItem({
    required IconData icon,
    required String title,
    required String desc,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: const Color(0xFF1B365D).withAlpha(20),
            borderRadius: BorderRadius.circular(10),
          ),
          child: Icon(icon, size: 24, color: const Color(0xFF1B365D)),
        ),
        const SizedBox(width: 14),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                title,
                style: const TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: Color(0xFF1B365D),
                ),
              ),
              const SizedBox(height: 4),
              Text(
                desc,
                style: const TextStyle(fontSize: 13, height: 1.4, color: Color(0xFF666666)),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildPinSetupPage() {
    final currentCode = _isConfirming ? _confirmPin : _initialPin;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 8.0),
      child: Column(
        children: [
          Text(
            _isConfirming ? 'Confirm 6-Digit PIN' : 'Create 6-Digit App PIN',
            style: const TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w700,
              color: Color(0xFF1B365D),
            ),
          ),
          const SizedBox(height: 6),
          Text(
            _isConfirming
                ? 'Re-enter your PIN to verify'
                : 'Protects offline resident survey data when unattended',
            textAlign: TextAlign.center,
            style: const TextStyle(fontSize: 13, color: Color(0xFF666666)),
          ),
          const SizedBox(height: 20),
          // Masked dots (6)
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: List.generate(6, (index) {
              final isFilled = index < currentCode.length;
              return Container(
                margin: const EdgeInsets.symmetric(horizontal: 8.0),
                width: 16,
                height: 16,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: isFilled ? const Color(0xFF1B365D) : const Color(0xFFD6D5CE),
                  border: Border.all(
                    color: isFilled ? const Color(0xFF1B365D) : const Color(0xFFAAAAAA),
                    width: 1.5,
                  ),
                ),
              );
            }),
          ),
          if (_pinError != null) ...[
            const SizedBox(height: 12),
            Text(
              _pinError!,
              style: const TextStyle(
                color: Color(0xFFC53030),
                fontSize: 12,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
          const Spacer(),
          // Keypad
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16.0),
            child: Column(
              children: [
                _buildKeypadRow(['1', '2', '3']),
                const SizedBox(height: 10),
                _buildKeypadRow(['4', '5', '6']),
                const SizedBox(height: 10),
                _buildKeypadRow(['7', '8', '9']),
                const SizedBox(height: 10),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    const SizedBox(width: 72, height: 52),
                    _buildDigitButton('0'),
                    SizedBox(
                      width: 72,
                      height: 52,
                      child: IconButton(
                        icon: const Icon(Icons.backspace_outlined),
                        color: const Color(0xFF1B365D),
                        onPressed: _onDeletePressed,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
        ],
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
      height: 52,
      child: Material(
        color: Colors.white,
        borderRadius: BorderRadius.circular(10),
        elevation: 0.5,
        child: InkWell(
          borderRadius: BorderRadius.circular(10),
          onTap: () => _onDigitPressed(digit),
          child: Center(
            child: Text(
              digit,
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w600,
                color: Color(0xFF1B365D),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
