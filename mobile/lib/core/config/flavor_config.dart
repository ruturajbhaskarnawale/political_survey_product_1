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

  static FlavorConfig? _current;

  static FlavorConfig get current {
    if (_current == null) {
      initialize(AppFlavor.dev);
    }
    return _current!;
  }

  static set current(FlavorConfig val) => _current = val;

  static void initialize(AppFlavor flavor) {
    switch (flavor) {
      case AppFlavor.dev:
        _current = const FlavorConfig(
          flavor: AppFlavor.dev,
          appTitle: 'Field Survey (Dev)',
          apiBaseUrl:
              'http://10.0.2.2:8000/api/v1', // Android emulator localhost alias
        );
        break;
      case AppFlavor.staging:
        _current = const FlavorConfig(
          flavor: AppFlavor.staging,
          appTitle: 'Field Survey (Staging)',
          apiBaseUrl: 'https://staging.fieldsurvey.internal/api/v1',
        );
        break;
      case AppFlavor.prod:
        _current = const FlavorConfig(
          flavor: AppFlavor.prod,
          appTitle: 'Field Survey',
          apiBaseUrl: 'https://api.fieldsurvey.internal/api/v1',
        );
        break;
    }
  }
}
