import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../lite_mode_provider.dart';
import '../tokens.dart';

class WaveformView extends ConsumerWidget {
  final double amplitude; // 0.0 - 1.0
  final bool isRecording;

  const WaveformView({
    super.key,
    required this.amplitude,
    required this.isRecording,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isLiteMode = ref.watch(liteModeProvider);
    final prefersReducedMotion = MediaQuery.disableAnimationsOf(context);

    if (isLiteMode || prefersReducedMotion) {
      return Container(
        height: 56,
        padding: const EdgeInsets.symmetric(horizontal: AppSpacing.md),
        decoration: BoxDecoration(
          color: AppColors.surfaceCard,
          borderRadius: BorderRadius.circular(AppRadii.card),
          border: Border.all(color: AppColors.borderHairline),
          boxShadow: AppShadows.card,
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              isRecording ? Icons.graphic_eq : Icons.mic_none,
              color: isRecording
                  ? AppColors.statusError
                  : AppColors.textSecondary,
            ),
            const SizedBox(width: 8),
            Text(
              isRecording ? 'Capturing Audio (Lite Mode)' : 'Ready for Audio',
              style: TextStyle(
                color: isRecording
                    ? AppColors.statusError
                    : AppColors.textSecondary,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
      );
    }

    return RepaintBoundary(
      child: Container(
        height: 64,
        padding: const EdgeInsets.symmetric(
          horizontal: AppSpacing.md,
          vertical: AppSpacing.xs,
        ),
        decoration: BoxDecoration(
          color: AppColors.surfaceCard,
          borderRadius: BorderRadius.circular(AppRadii.card),
          border: Border.all(
            color: isRecording
                ? AppColors.statusError.withAlpha(120)
                : AppColors.borderHairline,
          ),
          boxShadow: AppShadows.card,
        ),
        child: CustomPaint(
          painter: _WaveformPainter(
            amplitude: isRecording ? amplitude : 0.05,
            color: isRecording
                ? AppColors.statusError
                : AppColors.controlDisabled,
          ),
          child: const SizedBox.expand(),
        ),
      ),
    );
  }
}

class _WaveformPainter extends CustomPainter {
  final double amplitude;
  final Color color;

  _WaveformPainter({required this.amplitude, required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..strokeWidth = 3.0
      ..strokeCap = StrokeCap.round;

    const barCount = 32;
    final spacing = size.width / barCount;
    final midY = size.height / 2;

    for (int i = 0; i < barCount; i++) {
      final phase = sin((i / barCount) * pi);
      final heightFactor = (amplitude * phase * 0.9 + 0.1).clamp(0.08, 1.0);
      final barHeight = (size.height / 2) * heightFactor;

      final x = (i * spacing) + (spacing / 2);
      canvas.drawLine(
        Offset(x, midY - barHeight),
        Offset(x, midY + barHeight),
        paint,
      );
    }
  }

  @override
  bool shouldRepaint(covariant _WaveformPainter oldDelegate) {
    return oldDelegate.amplitude != amplitude || oldDelegate.color != color;
  }
}
