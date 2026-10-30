import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../tokens.dart';

class AmbientHeader extends ConsumerWidget {
  final Widget child;

  const AmbientHeader({super.key, required this.child});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Container(
      decoration: const BoxDecoration(
        color: AppColors.surfaceCard,
        border: Border(
          bottom: BorderSide(color: AppColors.borderHairline, width: 1.0),
        ),
      ),
      child: child,
    );
  }
}
