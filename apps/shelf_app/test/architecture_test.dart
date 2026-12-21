import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

void main() {
  group('NFR-01 Layer and feature isolation rules', () {
    final featuresDir = Directory('../../packages');

    test('domain layers never import Flutter, Dio, storage, data, or presentation', () {
      final violations = <String>[];
      for (final file in _dartFilesIn(featuresDir)) {
        final path = file.path.replaceAll('\\', '/');
        if (!path.contains('/lib/src/domain/')) continue;

        final content = file.readAsStringSync();
        for (final banned in [
          'package:flutter/',
          'package:dio/',
          'package:shared_preferences/',
          'package:flutter_secure_storage/',
          '/src/data/',
          '/src/presentation/',
        ]) {
          if (content.contains(banned)) {
            violations.add('$path imports $banned');
          }
        }
      }
      expect(violations, isEmpty, reason: violations.join('\n'));
    });

    test('presentation layers never import data layers', () {
      final violations = <String>[];
      for (final file in _dartFilesIn(featuresDir)) {
        final path = file.path.replaceAll('\\', '/');
        if (!path.contains('/lib/src/presentation/')) continue;

        final content = file.readAsStringSync();
        if (content.contains('/src/data/')) {
          violations.add('$path imports data layer');
        }
      }
      expect(violations, isEmpty, reason: violations.join('\n'));
    });

    test('feature packages never import another feature package', () {
      final violations = <String>[];
      const packages = ['feature_auth', 'feature_catalog'];
      for (final pkg in packages) {
        final dir = Directory('../../packages/$pkg/lib');
        if (!dir.existsSync()) continue;
        for (final file in _dartFilesIn(dir)) {
          final content = file.readAsStringSync();
          for (final other in packages.where((p) => p != pkg)) {
            if (content.contains('package:$other/')) {
              violations.add('${file.path} cross-imports $other');
            }
          }
        }
      }
      expect(violations, isEmpty, reason: violations.join('\n'));
    });
  });
}

Iterable<File> _dartFilesIn(Directory root) sync* {
  if (!root.existsSync()) return;
  for (final entity in root.listSync(recursive: true)) {
    if (entity is File && entity.path.endsWith('.dart')) {
      yield entity;
    }
  }
}
