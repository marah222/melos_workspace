/// Runtime configuration injected per flavor entrypoint.
class AppConfig {
  /// Creates an immutable [AppConfig].
  const AppConfig({
    required this.flavor,
    required this.appName,
    required this.baseUrl,
    required this.useFakeRemote,
    required this.enableLogging,
  });

  /// Short flavor name (for example, dev, staging, prod).
  final String flavor;

  /// Human-readable application title for this flavor.
  final String appName;

  /// Base API URL used by remote data sources.
  final String baseUrl;

  /// When true, swaps network data sources for in-memory fakes.
  final bool useFakeRemote;

  /// Enables HTTP request logging for non-production flavors.
  final bool enableLogging;
}
