import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../features/auth/presentation/auth_notifier.dart';
import '../features/auth/presentation/login_screen.dart';
import '../features/auth/presentation/app_lock_notifier.dart';
import '../features/auth/presentation/app_lock_screen.dart';
import '../features/auth/presentation/onboarding_screen.dart';
import '../features/splash/presentation/splash_screen.dart';
import '../features/home/presentation/home_screen.dart';
import '../features/surveys/presentation/assignment_screen.dart';
import '../features/surveys/presentation/surveys_hub_screen.dart';
import '../features/surveys/presentation/survey_detail_screen.dart';
import '../features/consent/presentation/consent_screen.dart';
import '../features/consent/presentation/consent_receipt_screen.dart';
import '../features/recording/presentation/checklist_screen.dart';
import '../features/recording/presentation/structured_survey_screen.dart';
import '../features/recording/presentation/recording_screen.dart';
import '../features/recording/presentation/survey_review_screen.dart';
import '../features/evidence/presentation/evidence_results_screen.dart';
import '../features/review/presentation/supervisor_review_screen.dart';
import '../features/settings/presentation/settings_screen.dart';
import '../core/l10n/app_localizations.dart';

final _rootNavigatorKey = GlobalKey<NavigatorState>();

final routerProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authProvider);
  final lockState = ref.watch(appLockProvider);

  return GoRouter(
    navigatorKey: _rootNavigatorKey,
    initialLocation: authState.isAuthenticated ? '/' : '/login',
    redirect: (context, state) {
      final isAuthenticated = authState.isAuthenticated;
      final isSplash = state.matchedLocation == '/splash';
      final isOnboarding = state.matchedLocation == '/onboarding';
      final isLock = state.matchedLocation == '/lock';
      final isLogin = state.matchedLocation == '/login';

      // 1. App Lock Enforcement (5-min idle rule)
      if (lockState.isLocked) {
        if (!isLock && !isLogin && !isSplash) {
          return '/lock';
        }
      } else if (isLock) {
        return '/';
      }

      // 2. Public / Unauthenticated routing
      if (!isAuthenticated) {
        if (isSplash || isOnboarding || isLogin) {
          return null;
        }
        return '/login';
      }

      // 3. Authenticated user attempting to revisit login
      if (isLogin) {
        return '/';
      }

      // 4. Role guard for supervisor review queue
      if (state.matchedLocation == '/review') {
        final user = authState.user;
        if (user == null || !user.isSupervisorOrAdmin) {
          return '/';
        }
      }

      return null;
    },
    routes: [
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/lock',
        builder: (context, state) => const AppLockScreen(),
      ),
      GoRoute(
        path: '/login',
        builder: (context, state) {
          final isExpired = state.uri.queryParameters['sessionExpired'] == 'true';
          return LoginScreen(sessionExpired: isExpired);
        },
      ),
      // Active survey workflow routes (fullscreen, no bottom navigation bar)
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/assignment',
        builder: (context, state) => const AssignmentScreen(),
      ),
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/consent',
        builder: (context, state) => const ConsentScreen(),
      ),
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/receipt',
        builder: (context, state) => const ConsentReceiptScreen(),
      ),
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/checklist',
        builder: (context, state) => const ChecklistScreen(),
      ),
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/questions',
        builder: (context, state) => const StructuredSurveyScreen(),
      ),
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/record',
        builder: (context, state) => const RecordingScreen(),
      ),
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/review-submit',
        builder: (context, state) => const SurveyReviewScreen(),
      ),
      // Standalone evidence route (isolated from surveyor bottom navigation bar)
      GoRoute(
        parentNavigatorKey: _rootNavigatorKey,
        path: '/evidence',
        builder: (context, state) =>
            const SurveyResultsViewScreen(surveyId: 'recent-demo'),
      ),
      // Stateful shell route preserving tab state across tab switches
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) {
          return AppScaffoldShell(navigationShell: navigationShell);
        },
        branches: [
          // Branch 0: Home
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/',
                builder: (context, state) => const HomeScreen(),
              ),
            ],
          ),
          // Branch 1: Queue & Surveys Hub
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/queue',
                builder: (context, state) => const SurveysHubScreen(),
              ),
              GoRoute(
                path: '/surveys',
                builder: (context, state) => const SurveysHubScreen(),
              ),
              GoRoute(
                path: '/surveys/:id',
                builder: (context, state) {
                  final id = state.pathParameters['id'] ?? 'unknown';
                  return SurveyDetailScreen(surveyId: id);
                },
              ),
            ],
          ),
          // Branch 2: Supervisor QA Review
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/review',
                builder: (context, state) => const SupervisorReviewScreen(),
              ),
            ],
          ),
          // Branch 3: Settings & Profile
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/settings',
                builder: (context, state) => const SettingsScreen(),
              ),
            ],
          ),
        ],
      ),
    ],
  );
});

class AppScaffoldShell extends ConsumerWidget {
  final StatefulNavigationShell navigationShell;

  const AppScaffoldShell({super.key, required this.navigationShell});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final authState = ref.watch(authProvider);
    final isSupervisor = authState.user?.isSupervisorOrAdmin ?? false;
    final l10n = AppLocalizations.of(context);

    // Destination index mapping:
    // Supervisor: 4 tabs [0: Home, 1: Queue, 2: Review, 3: Settings]
    // Surveyor:   3 tabs [0: Home, 1: Queue, 2: Settings]
    int navBarIndex;
    if (isSupervisor) {
      navBarIndex = navigationShell.currentIndex.clamp(0, 3);
    } else {
      navBarIndex = navigationShell.currentIndex == 3
          ? 2
          : navigationShell.currentIndex.clamp(0, 1);
    }

    void onDestinationSelected(int index) {
      if (isSupervisor) {
        navigationShell.goBranch(index);
      } else {
        final branchIndex = index == 2 ? 3 : index;
        navigationShell.goBranch(branchIndex);
      }
    }

    return Scaffold(
      body: navigationShell,
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          border: Border(top: BorderSide(color: Color(0xFFE5E4DD), width: 1.0)),
          boxShadow: [
            BoxShadow(
              color: Color(0x0A000000),
              offset: Offset(0, -2),
              blurRadius: 8,
              spreadRadius: 0,
            ),
          ],
        ),
        child: SafeArea(
          top: false,
          child: NavigationBar(
            selectedIndex: navBarIndex,
            onDestinationSelected: onDestinationSelected,
            backgroundColor: Colors.white,
            elevation: 0,
            indicatorColor: const Color(0xFFE6F0EB),
            destinations: [
              NavigationDestination(
                icon: const Icon(Icons.home_outlined),
                selectedIcon: const Icon(Icons.home),
                label: l10n?.navHome ?? 'Home',
              ),
              NavigationDestination(
                icon: const Icon(Icons.cloud_sync_outlined),
                selectedIcon: const Icon(Icons.cloud_sync),
                label: l10n?.navQueue ?? 'Queue',
              ),
              if (isSupervisor)
                NavigationDestination(
                  icon: const Icon(Icons.fact_check_outlined),
                  selectedIcon: const Icon(Icons.fact_check),
                  label: l10n?.navReview ?? 'Review',
                ),
              NavigationDestination(
                icon: const Icon(Icons.settings_outlined),
                selectedIcon: const Icon(Icons.settings),
                label: l10n?.navSettings ?? 'Settings',
              ),
            ],
          ),
        ),
      ),
    );
  }
}
