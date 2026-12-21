import 'dart:async';

import 'package:core/core.dart';
import 'package:dio/dio.dart';
import 'package:feature_auth/src/data/datasources/auth_remote_data_source.dart';
import 'package:feature_auth/src/data/mappers/session_mapper.dart';
import 'package:feature_auth/src/domain/entities/session.dart';
import 'package:feature_auth/src/domain/repositories/auth_repository.dart';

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
