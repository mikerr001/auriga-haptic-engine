---
name: haptic-engine lib export pattern
description: How @workspace/haptic-engine is exported so esbuild can bundle it in the API server
---

In this monorepo, esbuild (used by the api-server) resolves workspace libs via the `exports` field in package.json, pointing directly to TypeScript source — NOT to a compiled dist. This matches the pattern used by @workspace/db.

**Rule:** Any `lib/*` package consumed by `artifacts/api-server` must have:
```json
"exports": { ".": "./src/index.ts" }
```
NOT `"main": "./dist/index.js"` (esbuild can't find it since emitDeclarationOnly doesn't emit JS).

**Why:** esbuild bundles everything from source. The `exports` field pointing to `.ts` lets esbuild follow the import directly. A `main` pointing to `./dist/index.js` fails because no JS is ever emitted by tsc for composite libs with emitDeclarationOnly.

**How to apply:** When creating a new lib that will be imported by the API server, set the exports field to `./src/index.ts` and omit `main`.
