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
`test:core` gates publishing — the `e2e/` and `security/` suites do not.

- never run any of the npm publishing commands strictly

## Architecture

### Dual Entry Point System
- **`bin/cli.js`** — Development entry (`npm run dev`). Imports directly from `src/create-app.js`.
- **`bin/build-app-with.js`** — Published npm binary (`npx build-app-with`). Imports from
  `dist/build-app-with.mjs` (the webpack bundle). `src/` is not published (see `files` in package.json).
- Both files duplicate the same `parseCliArgs`/`showHelp`/`showVersion` logic. **Changes to CLI flags,
  help text, or arg parsing must be made in both** — they are not shared.

### Webpack Build
- Entry: `src/create-app.js` → Output: `dist/build-app-with.mjs` as a **native ES module**
  (`experiments.outputModule`, `library.type: 'module'`).
- Externals (not bundled): `inquirer`, `fs-extra`, `execa`, `chalk`, `ora`.
- Minification disabled for readable output.

### Core Application Flow (`src/create-app.js`)

The flow is **four staged phases**, deliberately ordered so the user sees the scaffold appear before
answering the long tail of questions:

1. **Initial prompts** — `getInitialPrompts(cliProjectName)`: framework, preset/setupType, project name,
   TypeScript. TypeScript must be resolved here because it selects the scaffold template.
2. **Official scaffold** — Vite/Rsbuild/Next.js each shell out to their upstream CLI
   (`create-vite`, `create-rsbuild`, `create-next-app`) via `secureExec`. These CLIs create the project
   directory themselves; `safeCreateDirectory()` is called **only** for Express/Fastify.
   Path is resolved first by `generateUniqueProjectPath()`, which auto-increments on conflict
   (`my-app` → `my-app-1`).
3. **Customization prompts** — `getCustomizationPrompts(initialAnswers)`: CSS framework, auth, structure,
   feature categories. Merged with stage-1 answers, then passed through `finalizeAnswers()`.
4. **Overlay generation** — Framework generator writes/overwrites files on top of the scaffold.

Post-generation: ensures `.gitignore` covers env files, creates an empty `.env`, then `installDependencies()`.

### Framework Generators

Five frameworks, two distinct strategies:

| Framework | Entry Point | Strategy |
|-----------|------------|----------|
| `vite-react` | `vite/vite-project-generator.js` | `createViteBase()` runs `create-vite`, then `generateViteProject()` overlays |
| `rsbuild-react` | `rsbuild/rsbuild-project-generator.js` | Same two-call shape; **reuses the Vite file/config generators** since the React code is bundler-agnostic |
| `nextjs` | `nextjs/nextjs-generator.js` | Runs `create-next-app`, then overlays configs + app files |
| `express` | `express/index.js` | Pure template generation; prompts again inside the generator |
| `fastify` | `fastify/index.js` | Same two-phase pattern as Express |

**Overlay pattern** (Vite/Rsbuild/Next.js): never write `package.json` wholesale. Read the scaffold's
`package.json`, merge in `getOverlayDependencies(answers)` from `src/generators/package-json-generator.js`,
write it back. `generateProjectFiles(path, answers, { overlay: true })` skips `public/` and `index.html`
because the upstream CLI already produced them.

Backend generators (express/fastify) follow: `index.js` → `prompts.js` → `project-generator.js` →
`templates/`. Each template module is a JS function returning a file-content string.

Shared React file generation lives under `src/generators/vite/`: `file-generator.js` dispatches to one of
three structure modules in `structures/` (simple, feature-based, domain-driven), plus config generators
for Tailwind, ESLint, and Prettier.

### Prompting System (`src/prompts/index.js`)

Live exports used by the main flow:
- **`getInitialPrompts(cliProjectName)`** — stage 1 (see flow above)
- **`getCustomizationPrompts(initialAnswers)`** — stage 3; `when` guards read `{...initialAnswers, ...answers}`
  because stage-1 answers are not in inquirer's answer object here
- **`getFeaturePrompts(currentAnswers)`** — 7 feature categories (routing, state, forms, animations,
  drag-drop, UI libs, utilities), gated on `setupType === 'customize'` or a non-preset Vite/Rsbuild config
- **`finalizeAnswers(answers)`** — forces TypeScript for Next.js and Rsbuild, defaults it true for Vite,
  applies preset features, derives `setupType` from `vitePreset`

`getPrompts()` is the **legacy single-stage builder** — retained only because `security/security-fixes.test.js`
still calls it. It is not on the live path; changing prompt behavior means editing the staged functions.

**Preset system**: Vite and Rsbuild share `vitePreset` (starter/standard/full/custom) defined in
`src/constants/vite-features.js` — `PRESET_FEATURES` maps preset → feature set, `DEPENDENCY_VERSIONS` pins
versions, `FEATURE_PACKAGES` maps feature → npm package, `DEV_DEPENDENCIES` marks which land in devDeps.
Next.js and the backends use a `setupType` (default/customize) toggle instead. `presetToSetupType()` bridges
the two so shared `when` guards work.

### Security Layer
All shelling out and all path construction must go through these — no raw `execa`/`path.join` on
user-supplied values:
- **`src/utils/secure-exec.js`** — `secureExec()` plus per-CLI arg sanitizers
  (`sanitizeViteArgs`, `sanitizeRsbuildArgs`, `sanitizeNextJSArgs`), `validatePackageName()`,
  `validateCommandArgs()`. Adding a new framework means adding a sanitizer here.
- **`src/utils/path-security.js`** — `validateProjectName()`, `safePathJoin()`, `safeCreateDirectory()`,
  `generateUniqueProjectPath()`, boundary checks against path traversal.
- **`src/utils/security.js`** — secure secret generation for JWT, DB passwords, API keys.

### Testing
- `src/__tests__/` — `core/` (unit), `e2e/` (integration), `security/` (validation)
- `src/__tests__/setup.js` globally mocks fs-extra, inquirer, ora, chalk, execa, `console.*`, and
  `process.exit` (which throws instead of exiting). Tests assert against these mocks, not the filesystem.
- babel-jest transforms ESM → CJS; `transformIgnorePatterns` lets the ESM deps through Babel.
- Coverage is collected on every `npm test`, with thresholds set to current-low values in `jest.config.js`.

## Known Divergences

These are real, not bugs to fix incidentally — know them before trusting a grep:

- **`installDependencies()` is currently inert.** It early-returns unless `answers.postSetup` includes
  `'install'`, but `postSetupPrompts()` is only invoked by the unused legacy Next.js generator — the live
  flow never populates `postSetup`.
- **Unreferenced modules on no live import path**: `src/generators/vite-project-generator.js` (top-level,
  superseded by `vite/vite-project-generator.js`), `src/generators/vite/vite-config-generator.js` (only
  imported by that dead file), `src/generators/express/simple-generator.js`, `src/generators/nextjs/templates.js`.
- **`e2e/framework-generation.test.js` imports `nextjs/nextjs-project-generator.js`**, while production
  uses `nextjs/nextjs-generator.js`. The Next.js e2e test does not exercise the shipped code path.
- **`index.js` at the repo root** is the package `main` placeholder (a `console.log`) — unused by the CLI.

## Development Notes

- ES modules throughout (`"type": "module"`); Node.js 18+ and npm 8+ required.
- Templates are functions returning strings, with content branching on `answers` — no template files on disk.
- When adding a feature/package, update `src/constants/vite-features.js` (or
  `src/config/package-mappings.js` for cross-framework mappings) rather than hardcoding a version at the
  call site.
