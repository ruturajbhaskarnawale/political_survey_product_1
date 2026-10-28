enum AppFlavor { dev, staging, prod }

class FlavorConfig {
  final AppFlavor flavor;
  final String appTitle;
  final String apiBaseUrl;

  const FlavorConfig({
    required this.flavor,
    required this.appTitle,
    required this.apiBaseUrl,
  });

  static late FlavorConfig current;

  static void initialize(AppFlavor flavor) {
    switch (flavor) {
      case AppFlavor.dev:
        current = const FlavorConfig(
          flavor: AppFlavor.dev,
          appTitle: 'Field Survey (Dev)',
          apiBaseUrl: 'http://10.0.2.2:8000/api/v1', // Android emulator localhost alias
        );
        break;
      case AppFlavor.staging:
        current = const FlavorConfig(
          flavor: AppFlavor.staging,
          appTitle: 'Field Survey (Staging)',
          apiBaseUrl: 'https://staging.fieldsurvey.internal/api/v1',
        );
        break;
      case AppFlavor.prod:
        current = const FlavorConfig(
          flavor: AppFlavor.prod,
          appTitle: 'Field Survey',
          apiBaseUrl: 'https://api.fieldsurvey.internal/api/v1',
        );
        break;
    }
  }
}

