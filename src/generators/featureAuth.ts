import { VirtualFile, WorkspaceConfig } from '../types/blueprint';

export function generateFeatureAuth(config: WorkspaceConfig): VirtualFile[] {
  const pkg = config.featureOne.packageName;
  const f2 = config.featureTwo.packageName;
  const prefix = `packages/${pkg}`;
  const usesInjectable = config.diStrategy === 'get_it_injectable';

  return [
    {
      path: `${prefix}/pubspec.yaml`,
      packageGroup: 'feature_one',
      layer: 'config',
      language: 'yaml',
      summary: `Feature package ${pkg} encapsulating domain, data, and presentation layers.`,
      content: `name: ${pkg}
description: ${config.featureOne.label} feature package with strict Clean Architecture layers.
publish_to: none

environment:
  sdk: '${config.dartSdkRange}'
  flutter: '>=3.24.0'

dependencies:
  core:
    path: ../core
  dio: ^5.8.0+1
  equatable: ^2.0.7
  flutter:
    sdk: flutter
  flutter_bloc: ^9.1.0
  get_it: ^8.0.3${usesInjectable ? '\n  injectable: ^2.5.0' : ''}
  json_annotation: ^4.9.0

dev_dependencies:
  bloc_test: ^10.0.0
  build_runner: ^2.4.15
  flutter_test:
    sdk: flutter${usesInjectable ? '\n  injectable_generator: ^2.7.0' : ''}
  json_serializable: ^6.9.4
  mocktail: ^1.0.4
  very_good_analysis: ^7.0.0
`,
    },
    {
      path: `${prefix}/lib/${pkg}.dart`,
      packageGroup: 'feature_one',
      layer: 'di',
      language: 'dart',
      summary: `Public API barrel and DI module registration for ${pkg}.`,
      content: `/// Public API for ${pkg}. Internals under src/ are private by convention.
library;

import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:${pkg}/src/data/datasources/auth_fake_data_source.dart';
import 'package:${pkg}/src/data/datasources/auth_remote_data_source.dart';
import 'package:${pkg}/src/data/repository_impl/auth_repository_impl.dart';
import 'package:${pkg}/src/domain/repositories/auth_repository.dart';
import 'package:${pkg}/src/domain/usecases/restore_session.dart';
import 'package:${pkg}/src/domain/usecases/sign_in.dart';
import 'package:${pkg}/src/domain/usecases/sign_out.dart';
import 'package:get_it/get_it.dart';

export 'src/domain/entities/session.dart';
export 'src/domain/repositories/auth_repository.dart';
export 'src/domain/usecases/restore_session.dart';
export 'src/domain/usecases/sign_in.dart';
export 'src/domain/usecases/sign_out.dart';
export 'src/presentation/bloc/auth_bloc.dart';
export 'src/presentation/bloc/auth_event.dart';
export 'src/presentation/bloc/auth_state.dart';
export 'src/presentation/pages/login_page.dart';

/// Dependencies supplied by the composition root when registering ${pkg}.
class AuthDeps {
  /// Creates [AuthDeps].
  const AuthDeps({
    required this.config,
    required this.dio,
    required this.tokenStorage,
  });

  /// Active flavor configuration.
  final AppConfig config;

  /// Shared Dio HTTP client.
  final Dio dio;

  /// Secure token storage implementation.
  final TokenStorage tokenStorage;
}

/// Registers ${pkg} data sources, repositories, and use cases into [getIt].
void registerAuthModule(GetIt getIt, AuthDeps deps) {
  getIt
    ..registerLazySingleton<AuthRemoteDataSource>(
      () => deps.config.useFakeRemote
          ? const AuthFakeDataSource()
          : AuthDioRemoteDataSource(deps.dio),
    )
    ..registerLazySingleton<AuthRepository>(
      () => AuthRepositoryImpl(
        remoteDataSource: getIt<AuthRemoteDataSource>(),
        tokenStorage: deps.tokenStorage,
      ),
    )
    ..registerFactory<SignIn>(() => SignIn(getIt<AuthRepository>()))
    ..registerFactory<RestoreSession>(() => RestoreSession(getIt<AuthRepository>()))
    ..registerFactory<SignOut>(() => SignOut(getIt<AuthRepository>()));
}
`,
    },
    {
      path: `${prefix}/lib/src/domain/entities/session.dart`,
      packageGroup: 'feature_one',
      layer: 'domain',
      language: 'dart',
      summary: 'Immutable Equatable Session domain entity (pure Dart).',
      reqIds: ['FR-AUTH-01', 'NFR-07'],
      content: `import 'package:equatable/equatable.dart';

/// Represents an authenticated user session in the domain layer.
class Session extends Equatable {
  /// Creates a [Session].
  const Session({
    required this.token,
    required this.username,
  });

  /// Access token persisted in secure storage.
  final String token;

  /// Display username returned by the identity endpoint.
  final String username;

  @override
  List<Object?> get props => [token, username];
}
`,
    },
    {
      path: `${prefix}/lib/src/domain/repositories/auth_repository.dart`,
      packageGroup: 'feature_one',
      layer: 'domain',
      language: 'dart',
      summary: 'Pure-Dart repository contract for authentication operations.',
      reqIds: ['FR-AUTH-01', 'FR-AUTH-04', 'FR-AUTH-06'],
      content: `import 'package:core/core.dart';
import 'package:${pkg}/src/domain/entities/session.dart';

/// Contract abstracting remote sign-in and secure session persistence.
abstract interface class AuthRepository {
  /// Authenticates [username] and [password] and persists the returned session.
  Future<Result<Session>> signIn(String username, String password);

  /// Restores a stored session if present, or returns null.
  Future<Session?> restoreSession();

  /// Deletes the stored session token and emits false on [authChanges].
  Future<void> signOut();

  /// Emits authentication status updates for router refresh guards.
  Stream<bool> authChanges();
}
`,
    },
    {
      path: `${prefix}/lib/src/domain/usecases/sign_in.dart`,
      packageGroup: 'feature_one',
      layer: 'domain',
      language: 'dart',
      summary: 'Validates credentials client-side (FR-AUTH-02) before invoking AuthRepository.',
      reqIds: ['FR-AUTH-01', 'FR-AUTH-02'],
      content: `import 'package:core/core.dart';
import 'package:${pkg}/src/domain/entities/session.dart';
import 'package:${pkg}/src/domain/repositories/auth_repository.dart';

/// Validates user credentials and delegates sign-in to [AuthRepository].
class SignIn {
  /// Creates a [SignIn] use case.
  const SignIn(this._repository);

  final AuthRepository _repository;

  /// Executes validation (FR-AUTH-02) followed by sign-in.
  Future<Result<Session>> call(String username, String password) async {
    final trimmed = username.trim();
    if (trimmed.isEmpty) {
      return const Err(ValidationFailure('Username cannot be empty.'));
    }
    if (password.length < 6) {
      return const Err(
        ValidationFailure('Password must be at least 6 characters.'),
      );
    }
    return _repository.signIn(trimmed, password);
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/domain/usecases/restore_session.dart`,
      packageGroup: 'feature_one',
      layer: 'domain',
      language: 'dart',
      summary: 'Use case restoring a persisted session on app launch.',
      reqIds: ['FR-AUTH-04'],
      content: `import 'package:${pkg}/src/domain/entities/session.dart';
import 'package:${pkg}/src/domain/repositories/auth_repository.dart';

/// Restores a previously authenticated session from secure storage.
class RestoreSession {
  /// Creates a [RestoreSession] use case.
  const RestoreSession(this._repository);

  final AuthRepository _repository;

  /// Returns the saved [Session] or null if signed out.
  Future<Session?> call() => _repository.restoreSession();
}
`,
    },
    {
      path: `${prefix}/lib/src/domain/usecases/sign_out.dart`,
      packageGroup: 'feature_one',
      layer: 'domain',
      language: 'dart',
      summary: 'Use case deleting the stored token and signaling sign out.',
      reqIds: ['FR-AUTH-06'],
      content: `import 'package:${pkg}/src/domain/repositories/auth_repository.dart';

/// Signs the current user out and clears persisted session tokens.
class SignOut {
  /// Creates a [SignOut] use case.
  const SignOut(this._repository);

  final AuthRepository _repository;

  /// Executes sign out.
  Future<void> call() => _repository.signOut();
}
`,
    },
    {
      path: `${prefix}/lib/src/data/dto/login_response_dto.dart`,
      packageGroup: 'feature_one',
      layer: 'data',
      language: 'dart',
      summary: 'DTO for POST /auth/login supporting both DummyJSON accessToken and legacy token field.',
      reqIds: ['FR-AUTH-01'],
      content: `/// Network DTO representing a login response payload.
/// Note: Verify DummyJSON /auth/login docs on day 1 (accessToken vs token).
class LoginResponseDto {
  /// Creates a [LoginResponseDto].
  const LoginResponseDto({
    required this.token,
    required this.username,
  });

  /// Parses JSON safely, accepting either accessToken or token.
  factory LoginResponseDto.fromJson(Map<String, dynamic> json) {
    final token = (json['accessToken'] ?? json['token']) as String?;
    final username = json['username'] as String?;
    if (token == null || token.isEmpty || username == null) {
      throw const FormatException('Malformed login response payload.');
    }
    return LoginResponseDto(token: token, username: username);
  }

  /// Returned access token.
  final String token;

  /// Authenticated username.
  final String username;
}
`,
    },
    {
      path: `${prefix}/lib/src/data/mappers/session_mapper.dart`,
      packageGroup: 'feature_one',
      layer: 'data',
      language: 'dart',
      summary: 'Pure mapping function converting LoginResponseDto to Session.',
      content: `import 'package:${pkg}/src/data/dto/login_response_dto.dart';
import 'package:${pkg}/src/domain/entities/session.dart';

/// Maps a network [LoginResponseDto] into a pure domain [Session].
Session sessionFromDto(LoginResponseDto dto) => Session(
      token: dto.token,
      username: dto.username,
    );
`,
    },
    {
      path: `${prefix}/lib/src/data/datasources/auth_remote_data_source.dart`,
      packageGroup: 'feature_one',
      layer: 'data',
      language: 'dart',
      summary: 'Remote data source interface and Dio implementation for POST /auth/login.',
      reqIds: ['FR-AUTH-01', 'FR-AUTH-05'],
      content: `import 'package:dio/dio.dart';
import 'package:${pkg}/src/data/dto/login_response_dto.dart';

/// Remote contract for authentication requests.
abstract interface class AuthRemoteDataSource {
  /// Sends credentials to the auth endpoint and returns a [LoginResponseDto].
  Future<LoginResponseDto> login({
    required String username,
    required String password,
  });
}

/// Dio-backed implementation targeting POST /auth/login.
class AuthDioRemoteDataSource implements AuthRemoteDataSource {
  /// Creates an [AuthDioRemoteDataSource].
  const AuthDioRemoteDataSource(this._dio);

  final Dio _dio;

  @override
  Future<LoginResponseDto> login({
    required String username,
    required String password,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/auth/login',
      data: {'username': username, 'password': password},
    );
    final data = response.data;
    if (data == null) {
      throw const FormatException('Empty login response.');
    }
    return LoginResponseDto.fromJson(data);
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/data/datasources/auth_fake_data_source.dart`,
      packageGroup: 'feature_one',
      layer: 'data',
      language: 'dart',
      summary: 'In-memory fake remote data source for the dev flavor (runs offline).',
      reqIds: ['FR-APP-02'],
      content: `import 'package:dio/dio.dart';
import 'package:${pkg}/src/data/datasources/auth_remote_data_source.dart';
import 'package:${pkg}/src/data/dto/login_response_dto.dart';

/// In-memory auth remote used in the dev flavor with simulated latency.
class AuthFakeDataSource implements AuthRemoteDataSource {
  /// Creates an [AuthFakeDataSource].
  const AuthFakeDataSource({this.latency = const Duration(milliseconds: 350)});

  /// Artificial response delay to mirror real network UX.
  final Duration latency;

  @override
  Future<LoginResponseDto> login({
    required String username,
    required String password,
  }) async {
    await Future<void>.delayed(latency);
    if (username == 'wrong') {
      final options = RequestOptions(path: '/auth/login');
      throw DioException(
        requestOptions: options,
        type: DioExceptionType.badResponse,
        response: Response(requestOptions: options, statusCode: 400),
      );
    }
    return LoginResponseDto(token: 'dev-demo-token-123', username: username);
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/data/repository_impl/auth_repository_impl.dart`,
      packageGroup: 'feature_one',
      layer: 'data',
      language: 'dart',
      summary: 'Coordinates remote login, Dio error mapping, TokenStorage writes, and authChanges stream.',
      reqIds: ['FR-AUTH-01', 'FR-AUTH-03', 'FR-AUTH-04', 'FR-AUTH-05', 'FR-AUTH-06'],
      content: `import 'dart:async';

import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:${pkg}/src/data/datasources/auth_remote_data_source.dart';
import 'package:${pkg}/src/data/mappers/session_mapper.dart';
import 'package:${pkg}/src/domain/entities/session.dart';
import 'package:${pkg}/src/domain/repositories/auth_repository.dart';

/// Concrete [AuthRepository] wiring remote calls to [TokenStorage].
class AuthRepositoryImpl implements AuthRepository {
  /// Creates an [AuthRepositoryImpl].
  AuthRepositoryImpl({
    required AuthRemoteDataSource remoteDataSource,
    required TokenStorage tokenStorage,
  })  : _remote = remoteDataSource,
        _storage = tokenStorage;

  final AuthRemoteDataSource _remote;
  final TokenStorage _storage;
  final StreamController<bool> _changes = StreamController<bool>.broadcast();

  @override
  Future<Result<Session>> signIn(String username, String password) async {
    try {
      final dto = await _remote.login(username: username, password: password);
      final session = sessionFromDto(dto);
      await _storage.saveSession(token: session.token, username: session.username);
      _changes.add(true);
      return Ok(session);
    } on DioException catch (error) {
      return Err(mapDioException(error, isLoginRequest: true));
    } on FormatException {
      return const Err(ServerFailure('Unexpected auth payload.'));
    }
  }

  @override
  Future<Session?> restoreSession() async {
    final token = await _storage.readToken();
    final username = await _storage.readUsername();
    if (token == null || token.isEmpty) {
      _changes.add(false);
      return null;
    }
    final session = Session(token: token, username: username ?? 'Sam');
    _changes.add(true);
    return session;
  }

  @override
  Future<void> signOut() async {
    await _storage.clear();
    _changes.add(false);
  }

  @override
  Stream<bool> authChanges() => _changes.stream;
}
`,
    },
    {
      path: `${prefix}/lib/src/presentation/bloc/auth_event.dart`,
      packageGroup: 'feature_one',
      layer: 'presentation',
      language: 'dart',
      summary: 'Sealed AuthEvent hierarchy for app-wide AuthBloc.',
      reqIds: ['NFR-07'],
      content: `import 'package:equatable/equatable.dart';

/// Base sealed class for events handled by [AuthBloc].
sealed class AuthEvent extends Equatable {
  const AuthEvent();

  @override
  List<Object?> get props => const [];
}

/// Dispatched on startup to restore any persisted session.
final class AuthStarted extends AuthEvent {
  /// Creates an [AuthStarted] event.
  const AuthStarted();
}

/// Dispatched when the user submits the login form.
final class AuthSignInSubmitted extends AuthEvent {
  /// Creates an [AuthSignInSubmitted] event.
  const AuthSignInSubmitted({
    required this.username,
    required this.password,
  });

  /// Entered username.
  final String username;

  /// Entered password.
  final String password;

  @override
  List<Object?> get props => [username, password];
}

/// Dispatched when the user signs out or an HTTP 401 occurs.
final class AuthSignOutRequested extends AuthEvent {
  /// Creates an [AuthSignOutRequested] event.
  const AuthSignOutRequested();
}
`,
    },
    {
      path: `${prefix}/lib/src/presentation/bloc/auth_state.dart`,
      packageGroup: 'feature_one',
      layer: 'presentation',
      language: 'dart',
      summary: 'Sealed AuthState hierarchy for exhaustive UI switching.',
      reqIds: ['NFR-07'],
      content: `import 'package:core/core.dart';
import 'package:equatable/equatable.dart';
import 'package:${pkg}/src/domain/entities/session.dart';

/// Base sealed class representing authentication state.
sealed class AuthState extends Equatable {
  const AuthState();

  @override
  List<Object?> get props => const [];
}

/// Initial startup state while session restoration runs.
final class AuthInitial extends AuthState {
  /// Creates an [AuthInitial] state.
  const AuthInitial();
}

/// Transient loading state while sign-in is in flight.
final class AuthLoading extends AuthState {
  /// Creates an [AuthLoading] state.
  const AuthLoading();
}

/// Signed-in state carrying the active [session].
final class Authenticated extends AuthState {
  /// Creates an [Authenticated] state.
  const Authenticated(this.session);

  /// Active user session.
  final Session session;

  @override
  List<Object?> get props => [session];
}

/// Signed-out state restricting access to the login route.
final class Unauthenticated extends AuthState {
  /// Creates an [Unauthenticated] state.
  const Unauthenticated();
}

/// Error state carrying a typed [Failure] while keeping user on login.
final class AuthFailureState extends AuthState {
  /// Creates an [AuthFailureState].
  const AuthFailureState(this.failure);

  /// Domain failure shown inline or via snackbar.
  final Failure failure;

  @override
  List<Object?> get props => [failure];
}
`,
    },
    {
      path: `${prefix}/lib/src/presentation/bloc/auth_bloc.dart`,
      packageGroup: 'feature_one',
      layer: 'presentation',
      language: 'dart',
      summary: 'App-wide AuthBloc orchestrating restore, sign-in, and sign-out + cache clearing.',
      reqIds: ['FR-AUTH-01', 'FR-AUTH-02', 'FR-AUTH-04', 'FR-AUTH-05', 'FR-AUTH-06'],
      content: `import 'package:core/core.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:${pkg}/src/domain/usecases/restore_session.dart';
import 'package:${pkg}/src/domain/usecases/sign_in.dart';
import 'package:${pkg}/src/domain/usecases/sign_out.dart';
import 'package:${pkg}/src/presentation/bloc/auth_event.dart';
import 'package:${pkg}/src/presentation/bloc/auth_state.dart';

/// App-wide BLoC driving login, session restoration, sign-out, and route guards.
class AuthBloc extends Bloc<AuthEvent, AuthState> {
  /// Creates an [AuthBloc].
  AuthBloc({
    required SignIn signIn,
    required RestoreSession restoreSession,
    required SignOut signOut,
    required Future<void> Function() onSignedOut,
  })  : _signIn = signIn,
        _restoreSession = restoreSession,
        _signOut = signOut,
        _onSignedOut = onSignedOut,
        super(const AuthInitial()) {
    on<AuthStarted>(_onStarted);
    on<AuthSignInSubmitted>(_onSignInSubmitted);
    on<AuthSignOutRequested>(_onSignOutRequested);
  }

  final SignIn _signIn;
  final RestoreSession _restoreSession;
  final SignOut _signOut;

  /// Callback supplied by app shell to clear ${f2} cache without cross-importing.
  final Future<void> Function() _onSignedOut;

  Future<void> _onStarted(AuthStarted event, Emitter<AuthState> emit) async {
    final session = await _restoreSession();
    if (session != null) {
      emit(Authenticated(session));
    } else {
      emit(const Unauthenticated());
    }
  }

  Future<void> _onSignInSubmitted(
    AuthSignInSubmitted event,
    Emitter<AuthState> emit,
  ) async {
    emit(const AuthLoading());
    final result = await _signIn(event.username, event.password);
    switch (result) {
      case Ok(:final value):
        emit(Authenticated(value));
      case Err(:final failure):
        emit(AuthFailureState(failure));
    }
  }

  Future<void> _onSignOutRequested(
    AuthSignOutRequested event,
    Emitter<AuthState> emit,
  ) async {
    await _signOut();
    await _onSignedOut();
    emit(const Unauthenticated());
  }
}
`,
    },
    {
      path: `${prefix}/lib/src/presentation/pages/login_page.dart`,
      packageGroup: 'feature_one',
      layer: 'presentation',
      language: 'dart',
      summary: 'Clean Material 3 login screen displaying AuthBloc validation and error states.',
      reqIds: ['FR-AUTH-01', 'FR-AUTH-02', 'FR-AUTH-05'],
      content: `import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:${pkg}/src/presentation/bloc/auth_bloc.dart';
import 'package:${pkg}/src/presentation/bloc/auth_event.dart';
import 'package:${pkg}/src/presentation/bloc/auth_state.dart';

/// Material 3 login page delegating all validation and submission to [AuthBloc].
class LoginPage extends StatefulWidget {
  /// Creates a [LoginPage].
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _usernameController = TextEditingController();
  final _passwordController = TextEditingController();

  @override
  void dispose() {
    _usernameController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  void _submit() {
    context.read<AuthBloc>().add(
          AuthSignInSubmitted(
            username: _usernameController.text,
            password: _passwordController.text,
          ),
        );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('${config.appDisplayName}')),
      body: BlocBuilder<AuthBloc, AuthState>(
        builder: (context, state) {
          final isLoading = state is AuthLoading;
          final errorMessage = state is AuthFailureState ? state.failure.message : null;

          return Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 400),
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'Sign in',
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 20),
                    TextField(
                      key: const Key('username_field'),
                      controller: _usernameController,
                      enabled: !isLoading,
                      decoration: const InputDecoration(
                        labelText: 'Username',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      key: const Key('password_field'),
                      controller: _passwordController,
                      enabled: !isLoading,
                      obscureText: true,
                      decoration: const InputDecoration(
                        labelText: 'Password',
                        border: OutlineInputBorder(),
                      ),
                    ),
                    if (errorMessage != null) ...[
                      const SizedBox(height: 12),
                      Text(
                        errorMessage,
                        key: const Key('auth_error_text'),
                        style: TextStyle(color: Theme.of(context).colorScheme.error),
                      ),
                    ],
                    const SizedBox(height: 20),
                    FilledButton(
                      key: const Key('sign_in_button'),
                      onPressed: isLoading ? null : _submit,
                      child: isLoading
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : const Text('Sign in'),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}
`,
    },
    {
      path: `${prefix}/test/domain/sign_in_test.dart`,
      packageGroup: 'feature_one',
      layer: 'test',
      language: 'dart',
      summary: 'Pure-Dart unit tests for SignIn validation and repository delegation (UC-01).',
      reqIds: ['FR-AUTH-01', 'FR-AUTH-02'],
      content: `import 'package:core/core.dart';
import 'package:${pkg}/${pkg}.dart';
import 'package:flutter_test/flutter_test.dart';

class _FakeAuthRepo implements AuthRepository {
  int calls = 0;

  @override
  Future<Result<Session>> signIn(String username, String password) async {
    calls++;
    return Ok(Session(token: 'tok', username: username));
  }

  @override
  Future<Session?> restoreSession() async => null;

  @override
  Future<void> signOut() async {}

  @override
  Stream<bool> authChanges() => const Stream<bool>.empty();
}

void main() {
  group('FR-AUTH-01 / FR-AUTH-02 SignIn use case', () {
    test('AC-01a empty username returns ValidationFailure without calling repo', () async {
      final repo = _FakeAuthRepo();
      final useCase = SignIn(repo);

      final result = await useCase('   ', 'secret123');

      expect(result, isA<Err<Session>>());
      expect((result as Err<Session>).failure, isA<ValidationFailure>());
      expect(repo.calls, 0);
    });

    test('short password returns ValidationFailure without calling repo', () async {
      final repo = _FakeAuthRepo();
      final useCase = SignIn(repo);

      final result = await useCase('sam', '123');

      expect(result, isA<Err<Session>>());
      expect((result as Err<Session>).failure, isA<ValidationFailure>());
      expect(repo.calls, 0);
    });

    test('AC-01b valid credentials call repo and return Ok(Session)', () async {
      final repo = _FakeAuthRepo();
      final useCase = SignIn(repo);

      final result = await useCase('sam', 'secret123');

      expect(result, isA<Ok<Session>>());
      expect(repo.calls, 1);
    });
  });
}
`,
    },
    {
      path: `${prefix}/test/presentation/auth_bloc_test.dart`,
      packageGroup: 'feature_one',
      layer: 'test',
      language: 'dart',
      summary: 'bloc_test suite covering UC-01, UC-02, and UC-06 state transitions.',
      reqIds: ['FR-AUTH-02', 'FR-AUTH-04', 'FR-AUTH-05', 'FR-AUTH-06'],
      content: `import 'package:bloc_test/bloc_test.dart';
import 'package:core/core.dart';
import 'package:${pkg}/${pkg}.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockSignIn extends Mock implements SignIn {}
class _MockRestore extends Mock implements RestoreSession {}
class _MockSignOut extends Mock implements SignOut {}

void main() {
  late _MockSignIn signIn;
  late _MockRestore restore;
  late _MockSignOut signOut;
  late int clearedCount;

  setUp(() {
    signIn = _MockSignIn();
    restore = _MockRestore();
    signOut = _MockSignOut();
    clearedCount = 0;
  });

  AuthBloc buildBloc() => AuthBloc(
        signIn: signIn,
        restoreSession: restore,
        signOut: signOut,
        onSignedOut: () async => clearedCount++,
      );

  group('FR-AUTH-04 / FR-AUTH-05 / FR-AUTH-06 AuthBloc', () {
    const session = Session(token: 'abc', username: 'sam');

    blocTest<AuthBloc, AuthState>(
      'UC-02 emits Authenticated when stored session exists',
      build: () {
        when(() => restore()).thenAnswer((_) async => session);
        return buildBloc();
      },
      act: (bloc) => bloc.add(const AuthStarted()),
      expect: () => const [Authenticated(session)],
    );

    blocTest<AuthBloc, AuthState>(
      'AC-01c emits AuthLoading then AuthFailureState on invalid credentials',
      build: () {
        when(() => signIn('sam', 'wrong12'))
            .thenAnswer((_) async => const Err(InvalidCredentialsFailure()));
        return buildBloc();
      },
      act: (bloc) => bloc.add(
        const AuthSignInSubmitted(username: 'sam', password: 'wrong12'),
      ),
      expect: () => const [
        AuthLoading(),
        AuthFailureState(InvalidCredentialsFailure()),
      ],
    );

    blocTest<AuthBloc, AuthState>(
      'UC-06 signs out, triggers cache clear callback, emits Unauthenticated',
      build: () {
        when(() => signOut()).thenAnswer((_) async {});
        return buildBloc();
      },
      act: (bloc) => bloc.add(const AuthSignOutRequested()),
      expect: () => const [Unauthenticated()],
      verify: (_) => expect(clearedCount, 1),
    );
  });
}
`,
    },
    {
      path: `${prefix}/test/presentation/login_page_test.dart`,
      packageGroup: 'feature_one',
      layer: 'test',
      language: 'dart',
      summary: 'Widget test verifying inline validation failure message on LoginPage.',
      reqIds: ['FR-AUTH-02'],
      content: `import 'package:bloc_test/bloc_test.dart';
import 'package:core/core.dart';
import 'package:${pkg}/${pkg}.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';

class _MockAuthBloc extends MockBloc<AuthEvent, AuthState> implements AuthBloc {}

void main() {
  group('FR-AUTH-02 LoginPage widget', () {
    testWidgets('displays validation error when state is AuthFailureState', (tester) async {
      final bloc = _MockAuthBloc();
      when(() => bloc.state).thenReturn(
        const AuthFailureState(ValidationFailure('Username cannot be empty.')),
      );

      await tester.pumpWidget(
        MaterialApp(
          home: BlocProvider<AuthBloc>.value(
            value: bloc,
            child: const LoginPage(),
          ),
        ),
      );

      expect(find.byKey(const Key('auth_error_text')), findsOneWidget);
      expect(find.text('Username cannot be empty.'), findsOneWidget);
    });
  });
}
`,
    },
  ];
}
