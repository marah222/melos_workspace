import { VirtualFile, WorkspaceConfig } from '../types/blueprint';

export function generateCorePackage(config: WorkspaceConfig): VirtualFile[] {
  const prefix = 'packages/core';

  return [
    {
      path: `${prefix}/pubspec.yaml`,
      packageGroup: 'core',
      layer: 'config',
      language: 'yaml',
      summary: 'Shared core package containing Result, Failure, network, storage, and config contracts.',
      content: `name: core
description: Shared domain primitives, networking, secure storage, and flavor config.
publish_to: none
resolution: workspace

environment:
  sdk: '${config.dartSdkRange}'
  flutter: '>=3.24.0'

dependencies:
  dio: ^5.8.0+1
  flutter:
    sdk: flutter
  flutter_secure_storage: ^9.2.4
  shared_preferences: ^2.5.2

dev_dependencies:
  flutter_test:
    sdk: flutter
  mocktail: ^1.0.4
  very_good_analysis: ^7.0.0
`,
    },
    {
      path: `${prefix}/lib/core.dart`,
      packageGroup: 'core',
      layer: 'domain',
      language: 'dart',
      summary: 'Public API barrel for packages/core.',
      content: `/// Public exports for the shared core package.
library core;

export 'src/config/app_config.dart';
export 'src/failure.dart';
export 'src/network/auth_interceptor.dart';
export 'src/network/connectivity_checker.dart';
export 'src/network/dio_client.dart';
export 'src/network/error_mapper.dart';
export 'src/result.dart';
export 'src/storage/session_reader.dart';
export 'src/storage/token_storage.dart';
export 'src/ui/offline_banner.dart';
`,
    },
    {
      path: `${prefix}/lib/src/result.dart`,
      packageGroup: 'core',
      layer: 'domain',
      language: 'dart',
      summary: 'Sealed Result<T> type (Ok / Err) for explicit failure handling without FP dependencies.',
      reqIds: ['NFR-07'],
      content: `import 'package:core/src/failure.dart';

/// Represents either a successful value [Ok] or a typed domain [Err].
sealed class Result<T> {
  const Result();
}

/// Successful outcome wrapping [value].
final class Ok<T> extends Result<T> {
  /// Creates an [Ok] result carrying [value].
  const Ok(this.value);

  /// The successful payload returned by a repository or use case.
  final T value;
}

/// Failed outcome wrapping a sealed [Failure].
final class Err<T> extends Result<T> {
  /// Creates an [Err] result carrying [failure].
  const Err(this.failure);

  /// Typed domain failure describing what went wrong.
  final Failure failure;
}
`,
    },
    {
      path: `${prefix}/lib/src/failure.dart`,
      packageGroup: 'core',
      layer: 'domain',
      language: 'dart',
      summary: 'Sealed Failure hierarchy shared across domain, data, and presentation.',
      reqIds: ['NFR-07'],
      content: `/// Base class for all predictable domain and infrastructure failures.
sealed class Failure {
  /// Creates a [Failure] with a human-readable [message].
  const Failure(this.message);

  /// User-safe explanation of the failure cause.
  final String message;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other.runtimeType == runtimeType &&
          other is Failure &&
          other.message == message;

  @override
  int get hashCode => Object.hash(runtimeType, message);
}

/// Raised when there is no connectivity or a request times out.
final class NetworkFailure extends Failure {
  /// Creates a [NetworkFailure].
  const NetworkFailure([super.message = 'No internet connection.']);
}

/// Raised on 5xx responses, malformed JSON, or unexpected server errors.
final class ServerFailure extends Failure {
  /// Creates a [ServerFailure].
  const ServerFailure([super.message = 'Server error. Please try again.']);
}

/// Raised when login credentials are rejected (HTTP 400).
final class InvalidCredentialsFailure extends Failure {
  /// Creates an [InvalidCredentialsFailure].
  const InvalidCredentialsFailure([
    super.message = 'Invalid username or password.',
  ]);
}

/// Raised when client-side validation rejects user input before a network call.
final class ValidationFailure extends Failure {
  /// Creates a [ValidationFailure].
  const ValidationFailure(super.message);
}

/// Raised when local cache read or write operations fail.
final class CacheFailure extends Failure {
  /// Creates a [CacheFailure].
  const CacheFailure([super.message = 'Unable to access local cache.']);
}

/// Raised when the server returns HTTP 401 Unauthorized.
final class UnauthorizedFailure extends Failure {
  /// Creates an [UnauthorizedFailure].
  const UnauthorizedFailure([super.message = 'Session expired. Sign in again.']);
}
`,
    },
    {
      path: `${prefix}/lib/src/config/app_config.dart`,
      packageGroup: 'core',
      layer: 'flavors',
      language: 'dart',
      summary: 'Immutable flavor configuration passed once into bootstrap(config).',
      reqIds: ['FR-APP-02'],
      content: `/// Runtime configuration injected per flavor entrypoint.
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
`,
    },
    {
      path: `${prefix}/lib/src/storage/session_reader.dart`,
      packageGroup: 'core',
      layer: 'domain',
      language: 'dart',
      summary: 'Cross-feature interface allowing AuthInterceptor to read the token without importing feature_auth.',
      reqIds: ['NFR-01', 'FR-AUTH-03'],
      content: `/// Cross-feature contract for reading the persisted access token.
abstract interface class SessionReader {
  /// Returns the current access token, or null if signed out.
  Future<String?> readToken();
}
`,
    },
    {
      path: `${prefix}/lib/src/storage/token_storage.dart`,
      packageGroup: 'core',
      layer: 'data',
      language: 'dart',
      summary: 'Secure token persistence backed by flutter_secure_storage.',
      reqIds: ['FR-AUTH-03', 'FR-AUTH-06'],
      content: `import 'package:core/src/storage/session_reader.dart';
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
`,
    },
    {
      path: `${prefix}/lib/src/network/connectivity_checker.dart`,
      packageGroup: 'core',
      layer: 'domain',
      language: 'dart',
      summary: 'Connectivity check abstraction decoupled from platform plugins.',
      content: `/// Contract reporting whether the device can currently reach the network.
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
`,
    },
    {
      path: `${prefix}/lib/src/network/auth_interceptor.dart`,
      packageGroup: 'core',
      layer: 'data',
      language: 'dart',
      summary: 'Dio interceptor injecting bearer tokens and triggering sign out on HTTP 401.',
      reqIds: ['FR-AUTH-03', 'FR-AUTH-06'],
      content: `import 'package:core/src/storage/session_reader.dart';
import 'package:dio/dio.dart';

/// Attaches the stored bearer token and invokes [onUnauthorized] on 401.
class AuthInterceptor extends Interceptor {
  /// Creates an [AuthInterceptor].
  AuthInterceptor({
    required this.sessionReader,
    required this.onUnauthorized,
  });

  /// Reads the latest token without coupling core to feature_auth.
  final SessionReader sessionReader;

  /// Callback invoked when the server responds with HTTP 401.
  final void Function() onUnauthorized;

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final token = await sessionReader.readToken();
    if (token != null && token.isNotEmpty) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    if (err.response?.statusCode == 401) {
      onUnauthorized();
    }
    handler.next(err);
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/network/error_mapper.dart`,
      packageGroup: 'core',
      layer: 'data',
      language: 'dart',
      summary: 'Pure function mapping DioException and parsing errors to sealed Failure types.',
      reqIds: ['FR-AUTH-05', 'FR-CAT-05'],
      content: `import 'package:core/src/failure.dart';
import 'package:dio/dio.dart';

/// Maps a [DioException] to the corresponding domain [Failure].
Failure mapDioException(DioException error, {bool isLoginRequest = false}) {
  switch (error.type) {
    case DioExceptionType.connectionTimeout:
    case DioExceptionType.sendTimeout:
    case DioExceptionType.receiveTimeout:
    case DioExceptionType.connectionError:
      return const NetworkFailure();
    case DioExceptionType.badResponse:
      final status = error.response?.statusCode ?? 500;
      if (status == 400 && isLoginRequest) {
        return const InvalidCredentialsFailure();
      }
      if (status == 401) {
        return const UnauthorizedFailure();
      }
      return ServerFailure('Server responded with status $status.');
    case DioExceptionType.badCertificate:
    case DioExceptionType.cancel:
    case DioExceptionType.unknown:
      return const ServerFailure();
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/network/dio_client.dart`,
      packageGroup: 'core',
      layer: 'data',
      language: 'dart',
      summary: 'Factory configuring Dio with timeouts, baseUrl, logging, and AuthInterceptor.',
      content: `import 'package:core/src/config/app_config.dart';
import 'package:core/src/network/auth_interceptor.dart';
import 'package:dio/dio.dart';

/// Builds a configured [Dio] instance driven exclusively by [AppConfig].
Dio createDioClient({
  required AppConfig config,
  required AuthInterceptor authInterceptor,
}) {
  final dio = Dio(
    BaseOptions(
      baseUrl: config.baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      headers: const {'Content-Type': 'application/json'},
    ),
  );
  dio.interceptors.add(authInterceptor);
  if (config.enableLogging) {
    dio.interceptors.add(LogInterceptor(requestBody: false, responseBody: false));
  }
  return dio;
}
`,
    },
    {
      path: `${prefix}/lib/src/ui/offline_banner.dart`,
      packageGroup: 'core',
      layer: 'presentation',
      language: 'dart',
      summary: 'Reusable Material 3 offline status banner displayed above cached catalog items.',
      reqIds: ['FR-CAT-04'],
      content: `import 'package:flutter/material.dart';

/// Displays a subtle banner when the UI is rendering cached offline data.
class OfflineBanner extends StatelessWidget {
  /// Creates an [OfflineBanner].
  const OfflineBanner({
    required this.message,
    super.key,
  });

  /// Localized message explaining that cached data is shown.
  final String message;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Material(
      color: scheme.secondaryContainer,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        child: Row(
          children: [
            Icon(Icons.cloud_off_outlined, size: 18, color: scheme.onSecondaryContainer),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                message,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: scheme.onSecondaryContainer,
                    ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
`,
    },
    {
      path: `${prefix}/test/error_mapper_test.dart`,
      packageGroup: 'core',
      layer: 'test',
      language: 'dart',
      summary: 'Unit tests verifying Dio-to-Failure error mapping rules.',
      reqIds: ['FR-AUTH-05', 'FR-CAT-05'],
      content: `import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  final options = RequestOptions(path: '/auth/login');

  group('FR-AUTH-05 / FR-CAT-05 mapDioException', () {
    test('maps connection error to NetworkFailure', () {
      final ex = DioException(
        requestOptions: options,
        type: DioExceptionType.connectionError,
      );
      expect(mapDioException(ex), isA<NetworkFailure>());
    });

    test('maps HTTP 400 on login to InvalidCredentialsFailure', () {
      final ex = DioException(
        requestOptions: options,
        type: DioExceptionType.badResponse,
        response: Response(requestOptions: options, statusCode: 400),
      );
      expect(
        mapDioException(ex, isLoginRequest: true),
        isA<InvalidCredentialsFailure>(),
      );
    });

    test('maps HTTP 401 to UnauthorizedFailure', () {
      final ex = DioException(
        requestOptions: options,
        type: DioExceptionType.badResponse,
        response: Response(requestOptions: options, statusCode: 401),
      );
      expect(mapDioException(ex), isA<UnauthorizedFailure>());
    });

    test('maps HTTP 500 to ServerFailure', () {
      final ex = DioException(
        requestOptions: options,
        type: DioExceptionType.badResponse,
        response: Response(requestOptions: options, statusCode: 500),
      );
      expect(mapDioException(ex), isA<ServerFailure>());
    });
  });
}
`,
    },
  ];
}
