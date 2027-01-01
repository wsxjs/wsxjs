# RFC 0069 TDD evidence

## Red

- Root coverage first failed in CLI at 11.52% statements; added behavior tests to expose untested config and initialization paths.
- ESLint Flat Config test showed generated config imported `wsxPlugin` but did not register `plugins.wsx`; fixed detection to inspect plugin registration.
- Root coverage then exposed i18next and vite-plugin thresholds. Added lifecycle and transform tests without changing thresholds.
- Root coverage exposed ESLint plugin at 67.77% statements and 59.05% branches. Added RuleTester cases for lifecycle, keys, innerHTML, render control flow, and state aliases.
- Root coverage exposed base-components at 98.6%. Added the missing zero-width overflow case.
- Root coverage exposed router's `vitest --coverage` watch command. Changed it to `vitest run --coverage` so the workspace gate exits.

## Green

- `pnpm --filter @wsxjs/cli test:coverage`: passed; 88.51% statements, 80% branches, 100% functions.
- `pnpm --filter @wsxjs/wsx-i18next test:coverage`: passed; 98.38% statements, 91.66% branches, 100% functions.
- `pnpm --filter @wsxjs/wsx-vite-plugin test:coverage`: passed; 100% statements, branches, functions, and lines.
- `pnpm --filter @wsxjs/eslint-plugin-wsx test:coverage`: passed; 92.38% statements, 82.71% branches, 97.61% functions, 93.89% lines.
- `pnpm --filter @wsxjs/wsx-base-components test:coverage`: passed; 100% statements, branches, functions, and lines.
- `pnpm --filter @wsxjs/wsx-router test:coverage`: passed; 54 tests passed, 1 skipped. The script exited after one coverage run.
- `pnpm test:coverage`: passed; Turbo reported 23 successful tasks, 0 failures.
