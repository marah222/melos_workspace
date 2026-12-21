/// Contract reporting whether the device can currently reach the network.
abstract interface class ConnectivityChecker {
  /// Returns true when network requests should be attempted.
  Future<bool> get isOnline;
}

/// Default always-online implementation suitable for tests or web fallbacks.
class AlwaysOnlineChecker implements ConnectivityChecker {
  /// Creates an [AlwaysOnlineChecker].
  const AlwaysOnlineChecker();

  @override
  Future<bool> get isOnline async => true;
}
