import 'package:flutter/material.dart';

import '../tokens.dart';

class ConsentChoiceButtons extends StatelessWidget {
  final VoidCallback onAgree;
  final VoidCallback onDecline;
  final String agreeLabel;
  final String declineLabel;

  const ConsentChoiceButtons({
    super.key,
    required this.onAgree,
    required this.onDecline,
    required this.agreeLabel,
    required this.declineLabel,
  });

  @override
  Widget build(BuildContext context) {
    // Strictly neutral visual presentation per DPDP statutory consent principles
    return Row(
      children: [
        Expanded(
          child: SizedBox(
            height: AppTouchTargets.primaryAction,
            child: OutlinedButton.icon(
              icon: const Icon(
                Icons.close,
                color: AppColors.textSecondary,
                size: 20,
              ),
              label: Text(
                declineLabel,
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 13,
                  color: AppColors.textSecondary,
                ),
                textAlign: TextAlign.center,
              ),
              style: OutlinedButton.styleFrom(
                side: const BorderSide(
                  color: AppColors.borderHairline,
                  width: 1.5,
                ),
                backgroundColor: AppColors.surfaceCard,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppRadii.button),
                ),
              ),
              onPressed: onDecline,
            ),
          ),
        ),
        const SizedBox(width: AppSpacing.md),
        Expanded(
          child: SizedBox(
            height: AppTouchTargets.primaryAction,
            child: OutlinedButton.icon(
              icon: const Icon(
                Icons.check_circle_outline,
                color: AppColors.primaryForest,
                size: 20,
              ),
              label: Text(
                agreeLabel,
                style: const TextStyle(
                  fontWeight: FontWeight.w600,
                  fontSize: 13,
                  color: AppColors.primaryForest,
                ),
                textAlign: TextAlign.center,
              ),
              style: OutlinedButton.styleFrom(
                side: const BorderSide(
                  color: AppColors.borderHairline,
                  width: 1.5,
                ),
                backgroundColor: AppColors.surfaceCard,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(AppRadii.button),
                ),
              ),
              onPressed: onAgree,
            ),
          ),
        ),
      ],
    );
  }
}
