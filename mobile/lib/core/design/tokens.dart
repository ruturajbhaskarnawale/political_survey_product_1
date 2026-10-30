import 'package:flutter/material.dart';

class AppColors {
  // Canonical Brand Tokens (Modern Minimal Field Design System)
  static const canvasBackground = Color(0xFFF6F5F0); // Warm Ivory Canvas
  static const surfaceCard = Color(0xFFFFFFFF); // Crisp White Cards
  static const surfaceSubtle = Color(
    0xFFF0EFE9,
  ); // Grouped controls & subtle surfaces
  static const primaryForest = Color(
    0xFF164D40,
  ); // Deep Forest Green Hero & Active Nav
  static const primaryPressed = Color(0xFF103D33); // Darker Forest on press
  static const primarySoft = Color(0xFFE6F0EB); // Sage wash behind indicators
  static const accentGold = Color(0xFFD9B45B); // Restrained muted gold accent
  static const accentGoldSoft = Color(0xFFFDF4D8); // Soft gold wash

  // Typography Tokens
  static const textPrimary = Color(
    0xFF252B28,
  ); // High-contrast charcoal (>13:1 on canvas)
  static const textSecondary = Color(
    0xFF555E57,
  ); // Refined dark sage-grey (>6:1 on canvas & cards)
  static const textMuted = Color(0xFF767E78); // Decorative/hint metadata only

  // Border & Divider Tokens
  static const borderHairline = Color(
    0xFFE5E4DD,
  ); // Subtle 1px card outlines & dividers
  static const borderFocused = Color(0xFF164D40); // Active input outline

  // Semantic Status Tokens (Calibrated for WCAG AA >= 4.5:1 on light canvas)
  static const statusOnline = Color(0xFF1E7852); // Verified emerald
  static const statusOnlineSoft = Color(0xFFE7F4EE);
  static const statusWarning = Color(0xFF9A6208); // High-contrast amber
  static const statusWarningSoft = Color(0xFFFDF6E9);
  static const statusError = Color(0xFFBA2C27); // High-contrast crimson
  static const statusErrorSoft = Color(0xFFFAECEB);
  static const statusInfo = Color(0xFF1D58A7); // Clear informational blue
  static const statusInfoSoft = Color(0xFFEBF2FA);
  static const controlDisabled = Color(0xFFD9DAD5);

  // Backward-compatibility aliases for existing references
  static const deepTeal = primaryForest;
  static const lightTeal = Color(0xFF5EEAD4);
  static const deepIndigo = Color(0xFF354E6B);
  static const softIndigo = Color(0xFFA5B4FC);

  static const surfaceLight = canvasBackground;
  static const surfaceDark = Color(0xFF121B19);
  static const surfaceRaisedLight = surfaceCard;
  static const surfaceRaisedDark = Color(0xFF1B2724);

  static const relevantLight = statusOnline;
  static const relevantDark = Color(0xFF4ADE80);
  static const relevantGreen = statusOnline;
  static const offTopicLight = statusError;
  static const offTopicDark = Color(0xFFF87171);
  static const offTopicRed = statusError;
  static const uncertainLight = statusWarning;
  static const uncertainDark = Color(0xFFFBBF24);
  static const uncertainAmber = statusWarning;

  static const onlineEmerald = statusOnline;
  static const offlineAmber = statusWarning;
  static const recordingRed = statusError;
}

class AppSpacing {
  static const double xxs = 4.0;
  static const double xs = 8.0;
  static const double sm = 12.0;
  static const double md = 16.0;
  static const double lg = 20.0;
  static const double xl = 24.0;
  static const double xxl = 32.0;
  static const double hero = 40.0;
}

class AppRadii {
  static const double xs = 6.0;
  static const double sm = 10.0;
  static const double card = 16.0;
  static const double hero = 20.0;
  static const double button = 28.0;
  static const double chip = 999.0;
}

class AppTouchTargets {
  static const double minTarget = 48.0;
  static const double primaryAction = 54.0;
  static const double heroAction = 58.0;
}

class AppShadows {
  // Ultra-subtle, warm 4% elevation for modern minimal cards
  static const card = [
    BoxShadow(
      color: Color(0x0A000000),
      offset: Offset(0, 2),
      blurRadius: 8,
      spreadRadius: 0,
    ),
  ];

  static const navBar = [
    BoxShadow(
      color: Color(0x0D000000),
      offset: Offset(0, -2),
      blurRadius: 10,
      spreadRadius: 0,
    ),
  ];
}
