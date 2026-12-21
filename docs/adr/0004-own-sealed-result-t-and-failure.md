# ADR-0004: Own sealed Result<T> and Failure

- **Status**: Accepted
- **Date**: 2026-12-21

## Decision
Define lightweight Result<T> (Ok / Err) and sealed Failure hierarchy inside packages/core.

## Reason
Avoids external functional-programming dependencies and keeps error handling readable in interviews.

## Trade-offs & Cost
No built-in monad combinators like fold/flatMap chains unless added explicitly.

## What We Would Change at Scale
Keep sealed Failure centralized and add structured error codes for analytics and Sentry grouping.
