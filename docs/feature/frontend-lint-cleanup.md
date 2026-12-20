# Frontend ESLint cleanup

The frontend lint failures were caused by synchronous state updates in effects and manual memoization whose dependency lists did not match the values used by the calculation. The cleanup keeps the existing rules enabled and preserves the same user-facing behavior.

## Implementation decisions

- Provider-backed form drafts are synchronized with a guarded render-time update when their source record changes, rather than copying props in an effect.
- Effect-driven fetches update UI state from promise callbacks after the request completes. Loading state tied to a route or record is derived from the active key so old results are not presented as current.
- Browser installation and iOS detection use `useSyncExternalStore`, keeping browser state out of synchronous effect initialization and providing a server snapshot for rendering.
- Derived job-page values are calculated directly where manual `useMemo` did not provide a useful stable identity. Other memoized calculations depend on the complete objects they read.

## Validation

From `frontend/`, run:

```bash
npm run lint
npm test
npx tsc --noEmit
```

The cleanup addresses ESLint errors; unrelated warnings, such as image optimization and existing effect dependency warnings, are tracked separately.

Tracked by [issue #184](https://github.com/lethabomaepa11/mosaic-talent/issues/184).
