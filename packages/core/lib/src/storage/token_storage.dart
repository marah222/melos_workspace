import 'package:core/src/storage/session_reader.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Persists authentication tokens exclusively in secure platform storage.
class TokenStorage implements SessionReader {
  /// Creates a [TokenStorage] wrapping [FlutterSecureStorage].
  const TokenStorage(this._storage);

  static const String _tokenKey = 'auth_access_token';
  static const String _usernameKey = 'auth_username';

  final FlutterSecureStorage _storage;

  @override
  Future<String?> readToken() => _storage.read(key: _tokenKey);

  /// Reads the last authenticated username alongside the stored token.
  Future<String?> readUsername() => _storage.read(key: _usernameKey);

  /// Writes [token] and [username] to encrypted storage.
  Future<void> saveSession({
    required String token,
    required String username,
  }) async {
    await _storage.write(key: _tokenKey, value: token);
    await _storage.write(key: _usernameKey, value: username);
  }

  /// Removes all stored session credentials.
  Future<void> clear() async {
    await _storage.delete(key: _tokenKey);
    await _storage.delete(key: _usernameKey);
  }
}
