import 'package:flutter/material.dart';

import '../tokens.dart';

class LanguagePillSelector extends StatelessWidget {
  final String selectedLanguage;
  final ValueChanged<String> onLanguageSelected;

  const LanguagePillSelector({
    super.key,
    required this.selectedLanguage,
    required this.onLanguageSelected,
  });

  static const _languages = [
    {'code': 'en', 'label': 'English', 'native': 'English'},
    {'code': 'hi', 'label': 'Hindi', 'native': 'हिन्दी'},
    {'code': 'mr', 'label': 'Marathi', 'native': 'मराठी'},
  ];

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: _languages.map((lang) {
          final isSelected = lang['code'] == selectedLanguage;

          return Padding(
            padding: const EdgeInsets.only(right: 8.0),
            child: Semantics(
              selected: isSelected,
              label: 'Select language ${lang['label']}',
              child: InkWell(
                onTap: () => onLanguageSelected(lang['code']!),
                borderRadius: BorderRadius.circular(AppRadii.chip),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: isSelected
                        ? AppColors.primaryForest
                        : AppColors.surfaceCard,
                    borderRadius: BorderRadius.circular(AppRadii.chip),
                    border: Border.all(
                      color: isSelected
                          ? AppColors.primaryForest
                          : AppColors.borderHairline,
                      width: 1.0,
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (isSelected) ...[
                        const Icon(Icons.check, size: 16, color: Colors.white),
                        const SizedBox(width: 6),
                      ],
                      Text(
                        lang['native']!,
                        style: TextStyle(
                          color: isSelected
                              ? Colors.white
                              : AppColors.textPrimary,
                          fontWeight: isSelected
                              ? FontWeight.bold
                              : FontWeight.w500,
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}
