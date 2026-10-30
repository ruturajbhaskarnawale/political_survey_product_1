import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../surveys/domain/survey_draft.dart';
import '../../surveys/presentation/abandon_survey_dialog.dart';
import '../../../core/design/tokens.dart';

class StructuredSurveyScreen extends ConsumerStatefulWidget {
  const StructuredSurveyScreen({super.key});

  @override
  ConsumerState<StructuredSurveyScreen> createState() => _StructuredSurveyScreenState();
}

class _StructuredSurveyScreenState extends ConsumerState<StructuredSurveyScreen> {
  String _selectedAge = '26-40';
  String _selectedGender = 'Female';
  String _selectedPrimaryIssue = 'Drinking Water Availability & Quality';
  String? _validationError;

  final List<String> _ageBrackets = const ['18-25', '26-40', '41-60', '60+'];
  final List<String> _genders = const ['Female', 'Male', 'Other', 'Prefer not to say'];
  final List<String> _issues = const [
    'Drinking Water Availability & Quality',
    'Road Infrastructure & Potholes',
    'Waste Management & Sanitation',
    'Electricity & Street Lighting',
    'Healthcare & Dispensary Access',
  ];

  void _saveDemographics() {
    ref.read(surveyDraftProvider.notifier).updateDemographics(
      ageBracket: _selectedAge,
      gender: _selectedGender,
      primaryIssue: _selectedPrimaryIssue,
    );
  }

  void _proceedToAudio() {
    _saveDemographics();
    context.push('/record');
  }

  void _submitWithoutAudio() {
    _saveDemographics();
    context.push('/review-submit');
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) async {
        if (didPop) return;
        await showAbandonSurveyDialog(context);
      },
      child: Scaffold(
        backgroundColor: AppColors.canvasBackground,
        appBar: AppBar(
          title: const Text('Demographics & Questions'),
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
                // Info header
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.primarySoft,
                    borderRadius: BorderRadius.circular(AppRadii.card),
                    border: Border.all(color: AppColors.borderHairline),
                  ),
                  child: const Row(
                    children: [
                      Icon(Icons.bar_chart, size: 20, color: AppColors.primaryForest),
                      SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Demographic tags enable statistical sample weighting across wards.',
                          style: TextStyle(fontSize: 12, color: AppColors.primaryForest, fontWeight: FontWeight.w500),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: AppSpacing.lg),
                // Age bracket chips
                const Text(
                  'Age Bracket:',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.textPrimary),
                ),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: 8.0,
                  runSpacing: 8.0,
                  children: _ageBrackets.map((bracket) {
                    final isSelected = _selectedAge == bracket;
                    return ChoiceChip(
                      label: Text(bracket),
                      selected: isSelected,
                      selectedColor: AppColors.primarySoft,
                      side: BorderSide(
                        color: isSelected ? AppColors.primaryForest : AppColors.borderHairline,
                        width: isSelected ? 1.5 : 1.0,
                      ),
                      onSelected: (selected) {
                        if (selected) setState(() => _selectedAge = bracket);
                      },
                    );
                  }).toList(),
                ),
                const SizedBox(height: AppSpacing.lg),
                // Gender chips
                const Text(
                  'Gender:',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.textPrimary),
                ),
                const SizedBox(height: AppSpacing.sm),
                Wrap(
                  spacing: 8.0,
                  runSpacing: 8.0,
                  children: _genders.map((gender) {
                    final isSelected = _selectedGender == gender;
                    return ChoiceChip(
                      label: Text(gender),
                      selected: isSelected,
                      selectedColor: AppColors.primarySoft,
                      side: BorderSide(
                        color: isSelected ? AppColors.primaryForest : AppColors.borderHairline,
                        width: isSelected ? 1.5 : 1.0,
                      ),
                      onSelected: (selected) {
                        if (selected) setState(() => _selectedGender = gender);
                      },
                    );
                  }).toList(),
                ),
                const SizedBox(height: AppSpacing.lg),
                // Structured policy concerns
                const Text(
                  'Primary Civic Concern:',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppColors.textPrimary),
                ),
                const SizedBox(height: AppSpacing.sm),
                Container(
                  decoration: BoxDecoration(
                    color: AppColors.surfaceCard,
                    borderRadius: BorderRadius.circular(AppRadii.card),
                    border: Border.all(color: AppColors.borderHairline),
                  ),
                  child: Column(
                    children: _issues.map((issue) {
                      final isSelected = _selectedPrimaryIssue == issue;
                      return InkWell(
                        onTap: () => setState(() => _selectedPrimaryIssue = issue),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                          child: Row(
                            children: [
                              Icon(
                                isSelected ? Icons.radio_button_checked : Icons.radio_button_unchecked,
                                color: isSelected ? AppColors.primaryForest : AppColors.textSecondary,
                                size: 20,
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(issue, style: const TextStyle(fontSize: 13, color: AppColors.textPrimary)),
                              ),
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),
                ),
                if (_validationError != null) ...[
                  const SizedBox(height: AppSpacing.md),
                  Text(_validationError!, style: const TextStyle(color: AppColors.statusError, fontSize: 12)),
                ],
                const SizedBox(height: AppSpacing.xl),
                // Actions
                SizedBox(
                  height: AppTouchTargets.primaryAction,
                  child: ElevatedButton.icon(
                    icon: const Icon(Icons.mic, size: 20),
                    label: const Text('Proceed with Audio Interview', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.primaryForest,
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(AppRadii.button)),
                    ),
                    onPressed: _proceedToAudio,
                  ),
                ),
                const SizedBox(height: AppSpacing.sm),
                OutlinedButton(
                  style: OutlinedButton.styleFrom(
                    foregroundColor: AppColors.textPrimary,
                    side: const BorderSide(color: AppColors.borderHairline),
                  ),
                  onPressed: _submitWithoutAudio,
                  child: const Text('Submit Structured Data Only (No Audio)'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
