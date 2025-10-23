# EntGradeSec – Collaboration and Development Guidelines

This document captures project-specific practices to help multiple autonomous agents (including Claude and Junie) and human developers work together effectively without stepping on each other. Keep this concise, actionable, and grounded in the repo’s current setup.


## 1) Build and Run
- Web build/dev:
  - Dev server: `npm run dev` (Vite)
  - Production build: `npm run build` (tsc + Vite)
  - Preview build output: `npm run preview`
- Electron app:
  - Run Electron: `npm run electron` (production mode)
  - Dev Electron: `npm run electron-dev` (NODE_ENV=development)
  - Distributables: `npm run dist`, or platform targets `dist-win`, `dist-mac`. Electron-builder config lives in `package.json` → `build`.
- TypeScript:
  - Primary config: `tsconfig.json`
  - Test transpile config: `tsconfig.test.json` (CommonJS, noEmit=false, outDir=dist for tests)


## 2) Testing
- Framework: Jest via ts-jest.
- Root config: `jest.config.js`
  - Roots: `src`, `tests`
  - Test globs: `tests/**/*.test.ts`, `src/**/*.test.ts`
  - Projects: `unit`, `integration`, `security` (each maps to `tests/<suite>/**/*.test.ts`)
  - Test environment: node
  - Setup: `src/setupTests.ts` (imports `@jest/globals`)
  - Coverage: text, lcov, html, json → output in `coverage/`
- NPM scripts:
  - All tests: `npm test`
  - Watch: `npm run test:watch`
  - Coverage: `npm run test:coverage`
  - By suite: `npm run test:unit`, `npm run test:integration`, `npm run test:security`
- Adding tests:
  - Place unit tests under `tests/unit/`, integration under `tests/integration/`, security under `tests/security/`.
  - Use `.test.ts` suffix.
- Example: An existing unit test lives at `tests/unit/auth/authentication-manager.test.ts`. Use it as a pattern for structure and mocking (e.g., `jest.mock('electron-store')`, `jest.mock('bcryptjs')`).


## 3) Code Style and Conventions
- Module type: ESM (`"type": "module"` in package.json). Import sources with explicit `.js` extension for local TypeScript transpiled paths when they are referenced from tests (Jest config maps `...(.*)\.js$` → `$1`). Keep consistency with existing imports, e.g.:
  - In tests: `import { X } from '../../../src/foo/bar.js'`
- Keep runtime dependencies minimal; prefer devDependencies for tooling.
- Prefer small, cohesive modules in `src/` mirroring feature domains (e.g., `src/auth/`).
- Mock external services in unit tests; use integration tests for cross-module behavior.


## 4) Security and Secrets
- Auth and directory libraries present: `auth0`, `openid-client`, `ldapjs`, `activedirectory2`, `jsonwebtoken`, `bcryptjs`.
- Do not commit real credentials. Use `auth-config.example.json` for shape and keep `auth-config.json` out of VCS if it contains secrets.
- If tests require config, stub via environment variables or temporary fixtures within the test only.


## 5) Working with Claude (and other agents) – Collaboration Protocol
To avoid conflicting edits and ensure productive parallelism, use the following coordination rules.

- Ownership zones:
  - Claude is currently leading broader feature shaping and scaffolding.
  - Junie (this agent) focuses on minimal, surgical changes to satisfy issues, documentation, wiring, and test alignment.
  - Human maintainers arbitrate conflicts.

- Change boundaries:
  - Prefer additive changes over refactors when coordinating with Claude.
  - Avoid renaming public symbols or moving files unless required by an issue; if needed, include a clear rationale and update all references.

- Branching and PR flow:
  - Branch per issue: `feat/<short-id>-<slug>` or `fix/<short-id>-<slug>`.
  - Keep PRs small and self-contained; one logical change per PR.
  - Write clear PR descriptions including:
    - Problem statement
    - Minimal change set
    - Tests added/updated and how to run them

- Commit style:
  - Conventional summary line, imperative mood. Examples:
    - `docs: add Claude/Junie collaboration protocol to guidelines`
    - `test(auth): expand AuthenticationManager local auth coverage`

- Handoff tokens in code and issues:
  - When leaving partial work for Claude, add a concise comment block:
    - `// CLAUDE-HANDOFF: context, constraints, next step suggested`.
  - When expecting Junie to finish, use:
    - `// JUNIE-HANDOFF: context, constraints, next step suggested`.
  - Avoid verbose narration; include only what’s essential for the next action.

- Conflict prevention:
  - Announce file-level intent in PR descriptions (e.g., “touches src/auth/* and jest config mapping only”).
  - Prefer creating new modules over editing shared core when timelines overlap; follow up with a consolidation task.

- Testing expectations for changes:
  - New behavior must include unit tests; cross-module impacts should include an integration test.
  - Run `npm test` locally and verify coverage report if touching critical paths.


## 6) Debugging Tips (project-specific)
- Jest ESM interop: The jest `moduleNameMapper` rule maps `...(.*)\.js` to `$1` so TypeScript test imports that end with `.js` resolve correctly. If you see module not found errors, check import extensions and the mapper.
- Bcrypt and electron-store are safe to mock for pure unit tests to avoid environment-specific behavior.
- Electron packaging pulls from `dist/` plus `electron.cjs`/`preload.cjs` and `docs/**`. If runtime files are missing in packaged builds, confirm they are listed under `build.files` in package.json.


## 7) Minimal-change Principle
- When overlapping with Claude’s work, prefer documentation, tests, and narrowly scoped fixes rather than broader refactors.
- If an issue requires structural changes, document the intent in this file (short note) and in the PR, and keep the first step as a non-breaking shim to preserve Claude’s ongoing changes.


## 8) Verification Checklist (before merging)
- [ ] `npm run build` succeeds
- [ ] `npm test` passes (or targeted suites if justified)
- [ ] Coverage report generated when applicable (`npm run test:coverage`), and critical paths covered
- [ ] No accidental secrets added; diffs only include intended files
- [ ] Electron runs for smoke check if app code changed (`npm run electron-dev`)


## 9) How to extend these guidelines with Claude
- Discuss deltas in a dedicated PR labeled `guidelines`.
- Keep this file authoritative for agent coordination mechanisms; prefer updating this document over ad-hoc conventions in comments scattered across the codebase.
