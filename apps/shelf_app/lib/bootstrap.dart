import 'dart:async';

import 'package:core/core.dart';
import 'package:flutter/widgets.dart';

import 'package:shelf_app/app/app.dart';
import 'package:shelf_app/app/di.dart';

/// Shared entrypoint bootstrapping bindings, DI container, and [ShelfApp].
Future<void> bootstrap(AppConfig config) async {
  WidgetsFlutterBinding.ensureInitialized();
  final unauthorizedController = StreamController<void>.broadcast();
  final getIt = await configureDependencies(
    config: config,
    onUnauthorized: () => unauthorizedController.add(null),
  );
  runApp(
    ShelfApp(
      config: config,
      getIt: getIt,
      unauthorizedStream: unauthorizedController.stream,
    ),
  );
}
