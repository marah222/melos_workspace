/// Public API for feature_auth. Internals under src/ are private by convention.
library;

import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:feature_auth/src/data/datasources/auth_fake_data_source.dart';
import 'package:feature_auth/src/data/datasources/auth_remote_data_source.dart';
import 'package:feature_auth/src/data/repository_impl/auth_repository_impl.dart';
import 'package:feature_auth/src/domain/repositories/auth_repository.dart';
import 'package:feature_auth/src/domain/usecases/restore_session.dart';
import 'package:feature_auth/src/domain/usecases/sign_in.dart';
import 'package:feature_auth/src/domain/usecases/sign_out.dart';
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

/// Dependencies supplied by the composition root when registering feature_auth.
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

/// Registers feature_auth data sources, repositories, and use cases into [getIt].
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
