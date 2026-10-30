import 'package:flutter/material.dart';

import '../tokens.dart';

class ConnectivityBadge extends StatelessWidget {
  final bool isOnline;

  const ConnectivityBadge({super.key, this.isOnline = true});

  @override
  Widget build(BuildContext context) {
    final targetColor = isOnline
        ? AppColors.statusOnline
        : AppColors.statusWarning;
    final backgroundColor = isOnline
        ? AppColors.statusOnlineSoft
        : AppColors.statusWarningSoft;
    final text = isOnline ? 'Online (4G)' : 'Offline (Queued)';
    final icon = isOnline ? Icons.wifi : Icons.wifi_off;

    return Semantics(
      label: 'Network status: $text',
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(
          color: backgroundColor,
          borderRadius: BorderRadius.circular(AppRadii.chip),
          border: Border.all(color: targetColor.withAlpha(120), width: 1.0),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 14, color: targetColor),
            const SizedBox(width: 6),
            Text(
              text,
              style: TextStyle(
                color: targetColor,
                fontWeight: FontWeight.bold,
                fontSize: 11,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
