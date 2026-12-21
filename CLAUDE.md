# CLAUDE.md — Coding Agent Rules (Spec Section 17)

- The spec in `docs/spec.md` is the source of truth. Do not add features that are not in it.
- Work one task (T1 to T10) at a time. Write tests from the acceptance criteria first, then the code.
- Respect the dependency rules in section 6.2:
  - `domain` depends on Dart only plus `core`'s `Result` and `Failure`. No Flutter, no `dio`, no storage.
  - `data` depends on `domain` and `core`. Implements domain repositories.
  - `presentation` depends on `domain` and `core`. Never on `data`.
  - Feature packages never depend on each other. Cross-feature needs go through an interface in `core`.
- Domain is pure Dart. States, events, and failures are sealed classes. Entities are immutable and `Equatable`.
- No business logic in widgets. No `BuildContext` in BLoCs or use cases.
- Pin dependency versions and do not invent package APIs: check the package documentation before use.
- Run `melos run check` before declaring a task done. Report real output, never assumed output.
- Keep files small and named by role. Add a short doc comment on every public class explaining why it exists.
- Ask for a spec change when something is ambiguous instead of guessing.
