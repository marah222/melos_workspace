import 'package:core/core.dart';

/// Environment definitions passed into bootstrap(config) by main_*.dart files.
abstract final class FlavorConfigs {
  /// Shelf Dev configuration (Fake in-memory).
  static const AppConfig dev = AppConfig(
    flavor: 'dev',
    appName: 'Shelf Dev',
    baseUrl: 'https://dummyjson.com',
    useFakeRemote: true,
    enableLogging: true,
  );

  /// Shelf Staging configuration (DummyJSON API).
  static const AppConfig staging = AppConfig(
    flavor: 'staging',
    appName: 'Shelf Staging',
    baseUrl: 'https://dummyjson.com',
    useFakeRemote: false,
    enableLogging: true,
  );

  /// Shelf configuration (DummyJSON API).
  static const AppConfig prod = AppConfig(
    flavor: 'prod',
    appName: 'Shelf',
    baseUrl: 'https://dummyjson.com',
    useFakeRemote: false,
    enableLogging: false,
  );
}
