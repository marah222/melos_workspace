import 'package:feature_auth/src/data/dto/login_response_dto.dart';
import 'package:feature_auth/src/domain/entities/session.dart';

/// Maps a network [LoginResponseDto] into a pure domain [Session].
Session sessionFromDto(LoginResponseDto dto) => Session(
      token: dto.token,
      username: dto.username,
    );
