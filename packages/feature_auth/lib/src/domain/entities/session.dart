import 'package:equatable/equatable.dart';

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
