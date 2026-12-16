# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Development and Testing
```bash
npm run dev              # Run CLI from source (bin/cli.js → src/)
npm start                # Same as dev
npm run build            # Webpack bundle to dist/build-app-with.mjs
npm test                 # Run all tests (coverage always on — see jest.config.js)
npm run test:core        # Run only core/ tests (jest --testPathPattern=core)
npm run test:smoke       # Generate, install and build real projects (needs network; accepts name filters after --)
npm run test:watch       # Jest in watch mode
npm run test:coverage    # Jest with coverage report
npm run lint             # ESLint check
npm run lint:fix         # ESLint auto-fix
npm run format           # Prettier format src/
```

### Running a Single Test
```bash
npx jest src/__tests__/core/logger.test.js        # By file path
npx jest --testPathPattern="security-fixes"        # By pattern
npx jest --testNamePattern="should log info"       # By test name
```

`npm run dev` is fully interactive — it prompts and then scaffolds a real project in the current working
directory. Run it from a scratch directory, not the repo root.

### Publishing (maintainers)
```bash
npm run version:patch    # Bump patch, build, test, publish, push tags
npm run version:minor    # Bump minor
npm run version:major    # Bump major
```
`prepublishOnly` runs `npm run build && npm run test:core && npm run lint` automatically. Only
`test:core` gates publishing — the `security/` suite and the smoke test do not. Run `npm run test:smoke`
before a release: unit tests mock the filesystem and commands, so they cannot show that a project works.

- never run any of the npm publishing commands strictly

## Architecture

### Dual Entry Point System
- **`bin/cli.js`** — Development entry (`npm run dev`). Imports directly from `src/create-app.js`.
- **`bin/build-app-with.js`** — Published npm binary (`npx build-app-with`). Imports from
  `dist/build-app-with.mjs` (the webpack bundle). `src/` is not published (see `files` in package.json).
- Both call `runCli(createApp)` from **`bin/run-cli.js`**, which holds the CLI flags and help text.

### Webpack Build
- Entry: `src/create-app.js` → Output: `dist/build-app-with.mjs` as a **native ES module**
  (`experiments.outputModule`, `library.type: 'module'`).
- Externals (not bundled): `inquirer`, `fs-extra`, `execa`, `chalk`, `ora`.
- Minification disabled for readable output.

### Core Application Flow (`src/create-app.js`)

1. **Collect answers** — `collectAnswers(cliProjectName)` in `src/prompts/collect-answers.js` asks every
   question, then shows a review step where any answer can be changed. Nothing is created before the user confirms.
2. **`generateApp(answers)`** — `finalizeAnswers()`, then scaffold, then customize. It never prompts, and
   `scripts/smoke-test.js` calls it directly, so the smoke test covers the shipped path.
   - `generateUniqueProjectPath()` auto-increments on conflict (`my-app` → `my-app-1`).
   - If any step fails or the user presses Ctrl+C, the unfinished project folder is removed.
   - **scaffold** runs the official CLI through `secureExec`. The CLI creates the project directory.
   - **customize** adds the user's selections. Then env files are git-ignored and an empty `.env` is created.

### Framework Generators

Rule: run the official CLI, **keep its files**, and add only what the user selected.

| Framework | Official CLI | Added on top |
|-----------|--------------|--------------|
| `nextjs` | `create-next-app` | Selected packages, then `npm install` |
| `vite-react` | `create-vite` | Selected packages, Tailwind plugin and CSS import |
| `rsbuild-react` | `create-rsbuild` (`--tools tailwindcss`) | Selected packages |
| `express` | `express-generator` | Express 5; TypeScript files from `express/templates.js` |
| `fastify` | `fastify-cli generate` | Nothing |

`src/generators/overlay-dependencies.js` maps answers to packages (`getOverlayDependencies`) and merges them
into the scaffold's `package.json` (`mergeDependencies`). Never write `package.json` wholesale for React projects.

### Prompting System (`src/prompts/`)

- **`getPrompts()`** — the single ordered question list. Each question has a `label` for the review step, and
  `when` / `choices` functions that depend only on earlier answers.
- **`pruneAnswers()`** — after a change, drops answers that are no longer asked or valid, so only those are re-asked.
- **`finalizeAnswers()`** — fills in defaults (TypeScript on) and applies preset features.

**Preset system**: Vite and Rsbuild share `vitePreset` (starter/standard/full/custom) defined in
`src/constants/vite-features.js` — `PRESET_FEATURES` maps preset → feature set, `FEATURE_PACKAGES` maps
feature → npm package, `DEV_DEPENDENCIES` marks which land in devDeps. Next.js uses `setupType`
(default/customize). Versions live only in `src/registry/versions.js`.

### Security Layer
All shelling out and all path construction must go through these — no raw `execa`/`path.join` on
user-supplied values:
- **`src/utils/scaffolder-args.js`** — builds the arguments for each official CLI.
- **`src/utils/secure-exec.js`** — `secureExec()` runs only `npm install` and the pinned scaffolders, with the
  flags listed in `SCAFFOLDER_RULES`. Adding a framework means adding an argument builder and a rule.
  Commands get no stdin, and the whole process group is killed on timeout or Ctrl+C.
- **`src/core/interrupt.js`** — Ctrl+C handling: exits at a question, cleans up first during generation.
- **`src/utils/path-security.js`** — `validateProjectName()`, `safePathJoin()`, `generateUniqueProjectPath()`.
- **`src/utils/security.js`** — `sanitizeSensitiveData()` redacts secrets from log output.

### Testing
- `src/__tests__/` — `core/` (unit), `security/` (validation)
- `src/__tests__/setup.js` globally mocks fs-extra, inquirer, ora, chalk, execa and `console.*`.
  Tests assert against these mocks, not the filesystem.
- babel-jest transforms ESM → CJS; `transformIgnorePatterns` lets the ESM deps through Babel.
- Coverage is collected on every `npm test`, with thresholds set to current-low values in `jest.config.js`.

## Development Notes

- ES modules throughout (`"type": "module"`); Node.js 20.19+ and npm 10+ required.
- Keep code simple and self-explanatory. Add comments only when really necessary.
- When adding a feature/package, pin it in `src/registry/versions.js` and map it in
  `src/constants/vite-features.js` rather than hardcoding a version at the call site.
