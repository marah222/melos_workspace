/// Cross-feature contract for reading the persisted access token.
abstract interface class SessionReader {
  /// Returns the current access token, or null if signed out.
  Future<String?> readToken();
}
