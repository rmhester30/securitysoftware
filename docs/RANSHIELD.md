# RansomShield pilot (monitor only)

The Electron main process loads ransomshield.json from Electron's app.getPath('userData') on startup. No directories are monitored by default. Create a dedicated disposable test directory and a harmless decoy text file inside it. Configure absolute paths, e.g. on Windows:

```json
{"watchPaths":["C:\\RansomShieldLab"],"canaries":["C:\\RansomShieldLab\\decoy.txt"]}
```

Restart the app and open Ransomware Protection. Confirm the watcher is ready, then manually edit the decoy text file. Expect a detection alert, not a blocked or quarantined file. Test using only disposable fixtures. The monitor has limited recursion depth and excludes hidden paths and development directories; this is not complete endpoint coverage.

Run `npm ci`, `npm run build`, and `npx vitest run tests/unit/security/ransomshield.test.ts` in a development checkout. These commands have not been executed by the contributor.

## Current boundary

- Local filesystem detection only. No verified process attribution, encryption prevention, network isolation, backup integration or automatic response.
- Containment plans are recommendations only; no execution interface exists.
- Monitor readiness is not proof of complete visibility; missed events and false positives remain possible.
- Do not deploy as a replacement for EDR or backups.
- Before production: unify TypeScript and CJS implementations, authenticate privileged IPC, protect configuration and audit storage, integrate trusted endpoint telemetry, validate actual containment in a disposable VM, measure false positives and performance, and require independent release approval.
