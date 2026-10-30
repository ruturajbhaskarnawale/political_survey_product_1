import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../surveys/domain/survey_draft.dart';
import '../../surveys/presentation/abandon_survey_dialog.dart';
import '../../../core/design/tokens.dart';

class ConsentReceiptScreen extends ConsumerStatefulWidget {
  const ConsentReceiptScreen({super.key});

  @override
  ConsumerState<ConsentReceiptScreen> createState() => _ConsentReceiptScreenState();
}

class _ConsentReceiptScreenState extends ConsumerState<ConsentReceiptScreen> {
  final TextEditingController _phoneController = TextEditingController();
  bool _isReceiptSent = false;
  String? _phoneError;

  @override
  void dispose() {
    _phoneController.dispose();
    super.dispose();
  }

  void _validateAndShare() {
    final phone = _phoneController.text.trim();
    final regex = RegExp(r'^[6-9]\d{9}$');
    if (!regex.hasMatch(phone)) {
      setState(() {
        _phoneError = 'Please enter a valid 10-digit Indian mobile number';
      });
      return;
    }

    setState(() {
      _phoneError = null;
      _isReceiptSent = true;
    });

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('Receipt shared with +91 $phone via SMS/WhatsApp intent'),
        backgroundColor: AppColors.primaryForest,
      ),
    );
  }

  void _proceedToPrecheck() {
    final phone = _phoneController.text.trim();
    if (phone.isNotEmpty) {
      final regex = RegExp(r'^[6-9]\d{9}$');
      if (!regex.hasMatch(phone)) {
        setState(() {
          _phoneError = 'Please enter a valid 10-digit number or leave blank to skip';
        });
        return;
      }
    }

    ref.read(surveyDraftProvider.notifier).updateConsent(
      granted: true,
      phone: phone.isNotEmpty ? phone : null,
    );

    context.push('/checklist');
  }

  @override
  Widget build(BuildContext context) {
    final draft = ref.watch(surveyDraftProvider);
    final refCode = draft?.consentReferenceCode ?? 'PNE-7829-X';

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        await showAbandonSurveyDialog(context);
      },
      child: Scaffold(
        backgroundColor: AppColors.canvasBackground,
        appBar: AppBar(
          title: const Text('Consent Receipt & Contact'),
          leading: IconButton(
            icon: const Icon(Icons.close),
            onPressed: () => showAbandonSurveyDialog(context),
          ),
        ),
        body: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(AppSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // Reference code header card
                Container(
                  padding: const EdgeInsets.all(AppSpacing.lg),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceCard,
                    borderRadius: BorderRadius.circular(AppRadii.card),
                    border: Border.all(color: AppColors.borderHairline),
                    boxShadow: AppShadows.card,
                  ),
                  child: Column(
                    children: [
                      const Icon(Icons.receipt_long, size: 36, color: AppColors.primaryForest),
                      const SizedBox(height: 8),
                      const Text(
                        'DPDP Consent Reference Code',
                        style: TextStyle(fontSize: 13, color: AppColors.textSecondary),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        refCode,
                        style: const TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 2.0,
                          color: AppColors.primaryForest,
                        ),
                      ),
                      const SizedBox(height: 4),
                      const Text(
                        'Provide this reference code so respondent can withdraw consent later',
                        textAlign: TextAlign.center,
                        style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.lg),
                // Phone number input section
                const Text(
                  'Respondent Mobile Number (Optional):',
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Used solely to deliver the consent receipt with DPO hotline withdrawal details',
                  style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
                ),
                const SizedBox(height: AppSpacing.sm),
                TextField(
                  controller: _phoneController,
                  keyboardType: TextInputType.phone,
                  maxLength: 10,
                  decoration: InputDecoration(
                    prefixText: '+91 ',
                    prefixStyle: const TextStyle(fontWeight: FontWeight.bold, color: AppColors.textPrimary),
                    hintText: '9876543210',
                    errorText: _phoneError,
                    prefixIcon: const Icon(Icons.phone_android, size: 20, color: AppColors.textSecondary),
                    counterText: '',
                  ),
                ),
                const SizedBox(height: AppSpacing.md),
                // Receipt Preview
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.surfaceSubtle,
                    borderRadius: BorderRadius.circular(AppRadii.card),
                    border: Border.all(color: AppColors.borderHairline),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Consent Letter Preview (SMS / WhatsApp):',
                        style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: AppColors.textSecondary),
                      ),
                      const SizedBox(height: 6),
                      Text(
                        '"Govt Field Survey: Thank you for participating. Consent Ref: $refCode. To withdraw your consent or request audio purge, call DPO Hotline: 1800-572-8920."',
                        style: const TextStyle(fontSize: 12, fontStyle: FontStyle.italic, color: AppColors.textPrimary),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.md),
                // Share button
                OutlinedButton.icon(
                  icon: Icon(
                    _isReceiptSent ? Icons.check_circle : Icons.share,
                    color: _isReceiptSent ? AppColors.primaryForest : AppColors.textPrimary,
                  ),
                  label: Text(_isReceiptSent ? 'Receipt Shared ✓' : 'Send Receipt (SMS / WhatsApp)'),
                  style: OutlinedButton.styleFrom(
                    side: BorderSide(color: _isReceiptSent ? AppColors.primaryForest : AppColors.borderHairline),
                  ),
                  onPressed: _validateAndShare,
                ),
                const SizedBox(height: AppSpacing.xl),
                // Continue to Precheck
                SizedBox(
                  height: AppTouchTargets.primaryAction,
                  child: ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primaryForest,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadii.button)),
                    ),
                    onPressed: _proceedToPrecheck,
                    child: const Text('Proceed to Pre-Check', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

