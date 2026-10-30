import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../domain/survey_draft.dart';
import '../../../core/design/tokens.dart';

class AssignedHousehold {
  final String id;
  final String address;
  final String headOfHousehold;
  final String status;

  const AssignedHousehold({
    required this.id,
    required this.address,
    required this.headOfHousehold,
    this.status = 'Pending',
  });
}

class AssignmentScreen extends ConsumerStatefulWidget {
  const AssignmentScreen({super.key});

  @override
  ConsumerState<AssignmentScreen> createState() => _AssignmentScreenState();
}

class _AssignmentScreenState extends ConsumerState<AssignmentScreen> {
  final TextEditingController _searchController = TextEditingController();

  final List<AssignedHousehold> _allTargets = const [
    AssignedHousehold(
      id: 'target-01',
      address: 'House #402, Shanti Nagar, Lane 3',
      headOfHousehold: 'Ramesh Kulkarni',
    ),
    AssignedHousehold(
      id: 'target-02',
      address: 'House #405, Shanti Nagar, Lane 3',
      headOfHousehold: 'Anjali Patil',
    ),
    AssignedHousehold(
      id: 'target-03',
      address: 'House #412, Pragati Housing Society',
      headOfHousehold: 'Sunil Jadhav',
    ),
    AssignedHousehold(
      id: 'target-04',
      address: 'House #418, Pragati Housing Society',
      headOfHousehold: 'Kavita Shinde',
    ),
  ];

  List<AssignedHousehold> _filteredTargets = [];

  @override
  void initState() {
    super.initState();
    _filteredTargets = _allTargets;
    _searchController.addListener(_onSearchChanged);
  }

  @override
  void dispose() {
    _searchController.removeListener(_onSearchChanged);
    _searchController.dispose();
    super.dispose();
  }

  void _onSearchChanged() {
    final query = _searchController.text.toLowerCase().trim();
    setState(() {
      if (query.isEmpty) {
        _filteredTargets = _allTargets;
      } else {
        _filteredTargets = _allTargets
            .where(
              (t) =>
                  t.address.toLowerCase().contains(query) ||
                  t.headOfHousehold.toLowerCase().contains(query),
            )
            .toList();
      }
    });
  }

  void _selectAssigned(AssignedHousehold target) {
    ref.read(surveyDraftProvider.notifier).startNewDraft(
      mode: 'assigned',
      householdTargetId: target.id,
      householdAddress: target.address,
      householdHead: target.headOfHousehold,
      ward: 'Ward 42 (Pune South)',
    );
    context.push('/consent');
  }

  void _selectFreeform() {
    ref.read(surveyDraftProvider.notifier).startNewDraft(
      mode: 'freeform',
      householdAddress: 'Free-Form Household Walk-in',
      ward: 'Ward 42 (Pune South)',
    );
    context.push('/consent');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.canvasBackground,
      appBar: AppBar(
        title: const Text('Household Selection'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.go('/'),
        ),
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(AppSpacing.md),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Territorial context banner
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                decoration: BoxDecoration(
                  color: AppColors.primarySoft,
                  borderRadius: BorderRadius.circular(AppRadii.card),
                  border: Border.all(color: AppColors.borderHairline),
                ),
                child: const Row(
                  children: [
                    Icon(Icons.location_on, size: 20, color: AppColors.primaryForest),
                    SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        'Campaign: Pune South Civic 2026 • Ward 42',
                        style: TextStyle(
                          color: AppColors.primaryForest,
                          fontWeight: FontWeight.w600,
                          fontSize: 13,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              // Search input
              TextField(
                controller: _searchController,
                decoration: InputDecoration(
                  hintText: 'Search household address or name...',
                  prefixIcon: const Icon(Icons.search, size: 20, color: AppColors.textSecondary),
                  suffixIcon: _searchController.text.isNotEmpty
                      ? IconButton(
                          icon: const Icon(Icons.clear, size: 18),
                          onPressed: () => _searchController.clear(),
                        )
                      : null,
                ),
              ),
              const SizedBox(height: AppSpacing.md),
              // Free-form survey action card
              Material(
                color: Colors.white,
                borderRadius: BorderRadius.circular(AppRadii.card),
                elevation: 0.5,
                child: InkWell(
                  borderRadius: BorderRadius.circular(AppRadii.card),
                  onTap: _selectFreeform,
                  child: Container(
                    padding: const EdgeInsets.all(AppSpacing.md),
                    decoration: BoxDecoration(
                      border: Border.all(color: AppColors.primaryForest, width: 1.5),
                      borderRadius: BorderRadius.circular(AppRadii.card),
                    ),
                    child: const Row(
                      children: [
                        CircleAvatar(
                          backgroundColor: AppColors.primarySoft,
                          child: Icon(Icons.add_home_outlined, color: AppColors.primaryForest),
                        ),
                        SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Start Free-Form / Walk-in Household',
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  fontSize: 15,
                                  color: AppColors.primaryForest,
                                ),
                              ),
                              SizedBox(height: 2),
                              Text(
                                'Conduct unassigned survey at current GPS location',
                                style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
                              ),
                            ],
                          ),
                        ),
                        Icon(Icons.chevron_right, color: AppColors.primaryForest),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(height: AppSpacing.lg),
              Text(
                'Assigned Targets (${_filteredTargets.length} Remaining):',
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 14,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(height: AppSpacing.sm),
              // Target households list
              Expanded(
                child: _filteredTargets.isEmpty
                    ? const Center(
                        child: Text(
                          'No matching assigned households found.\nFree-form walk-in surveys permitted.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
                        ),
                      )
                    : ListView.separated(
                        itemCount: _filteredTargets.length,
                        separatorBuilder: (context, index) => const SizedBox(height: AppSpacing.sm),
                        itemBuilder: (context, index) {
                          final target = _filteredTargets[index];
                          return Card(
                            elevation: 0,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(AppRadii.card),
                              side: const BorderSide(color: AppColors.borderHairline),
                            ),
                            child: ListTile(
                              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                              leading: const CircleAvatar(
                                backgroundColor: Color(0xFFF0EFEB),
                                child: Icon(Icons.home_outlined, color: AppColors.textPrimary),
                              ),
                              title: Text(
                                target.address,
                                style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                  fontSize: 14,
                                  color: AppColors.textPrimary,
                                ),
                              ),
                              subtitle: Text(
                                'Head: ${target.headOfHousehold} • Status: ${target.status}',
                                style: const TextStyle(fontSize: 12, color: AppColors.textSecondary),
                              ),
                              trailing: const Icon(Icons.arrow_forward_ios, size: 14, color: AppColors.textSecondary),
                              onTap: () => _selectAssigned(target),
                            ),
                          );
                        },
                      ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
