import 'package:flutter/material.dart';

import 'tokens.dart';

@immutable
class FieldSemanticColors extends ThemeExtension<FieldSemanticColors> {
  final Color relevant;
  final Color offTopic;
  final Color uncertain;
  final Color online;
  final Color offline;
  final Color recording;

  const FieldSemanticColors({
    required this.relevant,
    required this.offTopic,
    required this.uncertain,
    required this.online,
    required this.offline,
    required this.recording,
  });

  @override
  FieldSemanticColors copyWith({
    Color? relevant,
    Color? offTopic,
    Color? uncertain,
    Color? online,
    Color? offline,
    Color? recording,
  }) {
    return FieldSemanticColors(
      relevant: relevant ?? this.relevant,
      offTopic: offTopic ?? this.offTopic,
      uncertain: uncertain ?? this.uncertain,
      online: online ?? this.online,
      offline: offline ?? this.offline,
      recording: recording ?? this.recording,
    );
  }

  @override
  FieldSemanticColors lerp(
    ThemeExtension<FieldSemanticColors>? other,
    double t,
  ) {
    if (other is! FieldSemanticColors) return this;
    return FieldSemanticColors(
      relevant: Color.lerp(relevant, other.relevant, t)!,
      offTopic: Color.lerp(offTopic, other.offTopic, t)!,
      uncertain: Color.lerp(uncertain, other.uncertain, t)!,
      online: Color.lerp(online, other.online, t)!,
      offline: Color.lerp(offline, other.offline, t)!,
      recording: Color.lerp(recording, other.recording, t)!,
    );
  }

  static const light = FieldSemanticColors(
    relevant: AppColors.statusOnline,
    offTopic: AppColors.statusError,
    uncertain: AppColors.statusWarning,
    online: AppColors.statusOnline,
    offline: AppColors.statusWarning,
    recording: AppColors.statusError,
  );

  static const dark = FieldSemanticColors(
    relevant: Color(0xFF4ADE80),
    offTopic: Color(0xFFF87171),
    uncertain: Color(0xFFFBBF24),
    online: Color(0xFF34D399),
    offline: Color(0xFFFBBF24),
    recording: Color(0xFFF87171),
  );
}

class AppTheme {
  static ThemeData light() {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: AppColors.primaryForest,
      primary: AppColors.primaryForest,
      onPrimary: Colors.white,
      secondary: AppColors.accentGold,
      surface: AppColors.surfaceCard,
      onSurface: AppColors.textPrimary,
      outline: AppColors.borderHairline,
      brightness: Brightness.light,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: AppColors.canvasBackground,
      appBarTheme: const AppBarTheme(
        backgroundColor: AppColors.canvasBackground,
        foregroundColor: AppColors.textPrimary,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          color: AppColors.textPrimary,
          fontSize: 18,
          fontWeight: FontWeight.bold,
          letterSpacing: -0.2,
        ),
      ),
      cardTheme: CardThemeData(
        color: AppColors.surfaceCard,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadii.card),
          side: const BorderSide(color: AppColors.borderHairline, width: 1.0),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: AppColors.surfaceCard,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadii.sm),
          borderSide: const BorderSide(
            color: AppColors.borderHairline,
            width: 1.0,
          ),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadii.sm),
          borderSide: const BorderSide(
            color: AppColors.borderHairline,
            width: 1.0,
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadii.sm),
          borderSide: const BorderSide(
            color: AppColors.borderFocused,
            width: 2.0,
          ),
        ),
        errorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadii.sm),
          borderSide: const BorderSide(
            color: AppColors.statusError,
            width: 1.5,
          ),
        ),
        focusedErrorBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppRadii.sm),
          borderSide: const BorderSide(
            color: AppColors.statusError,
            width: 2.0,
          ),
        ),
        labelStyle: const TextStyle(
          color: AppColors.textSecondary,
          fontSize: 14,
        ),
        hintStyle: const TextStyle(color: AppColors.textMuted, fontSize: 14),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: AppColors.primaryForest,
          foregroundColor: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadii.button),
          ),
          textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          foregroundColor: AppColors.primaryForest,
          side: const BorderSide(color: AppColors.borderHairline, width: 1.5),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppRadii.button),
          ),
          textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
        ),
      ),
      dividerTheme: const DividerThemeData(
        color: AppColors.borderHairline,
        thickness: 1,
        space: 1,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: AppColors.surfaceCard,
        elevation: 0,
        indicatorColor: AppColors.primarySoft,
        labelTextStyle: WidgetStateProperty.resolveWith((states) {
          final isSelected = states.contains(WidgetState.selected);
          return TextStyle(
            fontSize: 11,
            fontWeight: isSelected ? FontWeight.bold : FontWeight.w500,
            color: isSelected
                ? AppColors.primaryForest
                : AppColors.textSecondary,
          );
        }),
        iconTheme: WidgetStateProperty.resolveWith((states) {
          final isSelected = states.contains(WidgetState.selected);
          return IconThemeData(
            size: 22,
            color: isSelected
                ? AppColors.primaryForest
                : AppColors.textSecondary,
          );
        }),
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: AppColors.textPrimary,
        contentTextStyle: const TextStyle(
          color: Colors.white,
          fontSize: 13,
          fontWeight: FontWeight.w500,
        ),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadii.sm),
        ),
      ),
      extensions: const [FieldSemanticColors.light],
    );
  }

  static ThemeData dark() {
    final colorScheme = ColorScheme.fromSeed(
      seedColor: AppColors.lightTeal,
      primary: AppColors.lightTeal,
      secondary: AppColors.accentGold,
      surface: AppColors.surfaceDark,
      brightness: Brightness.dark,
    );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: AppColors.surfaceDark,
      cardTheme: CardThemeData(
        color: AppColors.surfaceRaisedDark,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppRadii.card),
          side: const BorderSide(color: Color(0xFF243632), width: 1.0),
        ),
      ),
      extensions: const [FieldSemanticColors.dark],
    );
  }
}
