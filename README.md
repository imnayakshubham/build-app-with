# Build App With

**Interactive CLI for scaffolding web applications with official CLIs**

[![npm version](https://img.shields.io/npm/v/build-app-with.svg)](https://www.npmjs.com/package/build-app-with)
[![license](https://img.shields.io/npm/l/build-app-with.svg)](LICENSE)
[![node](https://img.shields.io/node/v/build-app-with.svg)](package.json)

Choose a framework, pick your packages, review your choices, and get a working project.

## Quick Start

```bash
# Run directly (no install needed)
npx build-app-with

# Or provide a project name upfront
npx build-app-with my-app
```

**Prerequisites:** Node.js 20.19+ and npm 10+

```bash
npx build-app-with --help       # Show usage info
npx build-app-with --version    # Show version
```

## Supported Frameworks

Every project is created by the framework's own CLI, pinned to a tested version. Your selections are then added on top.

| Framework | Type | Official CLI |
|-----------|------|--------------|
| **Next.js** | Full-stack | `create-next-app` (App Router) |
| **Vite + React** | Frontend | `create-vite` |
| **Rsbuild + React** | Frontend | `create-rsbuild` |
| **Express.js** | Backend | `express-generator` |
| **Fastify** | Backend | `fastify-cli` |

**TypeScript is preselected for every framework**, and you can choose JavaScript instead.

`express-generator` only produces JavaScript for Express 4, so we update its output to Express 5 and, for TypeScript projects, replace its JavaScript files with TypeScript equivalents.

## Options

### Presets (Vite and Rsbuild)

| Preset | What's Included |
|--------|----------------|
| **Starter** | React + CSS only |
| **Standard** (default) | React Router, Zustand, React Hook Form, TanStack Query, Axios, React Icons, React Toastify |
| **Full** | Everything in Standard + Motion, TanStack Table, React Helmet Async, react-i18next |
| **Custom** | TanStack Query and Axios, plus the packages you choose |

Next.js has a Default / Customize choice. Default uses Tailwind CSS.

### CSS

Tailwind CSS is fully configured. Bootstrap, Material-UI, Chakra UI, Mantine and Styled Components are **installed but not set up**: follow their docs to add providers or stylesheets. Vanilla CSS adds nothing.

### Packages

These are also installed without setup code.

| Category | Options | Available in |
|----------|---------|--------------|
| **Authentication** | Clerk, Auth0, Firebase, Better Auth (Next.js only) | Next.js Customize, Vite/Rsbuild Custom |
| **Routing** | React Router | Vite/Rsbuild Custom |
| **State** | Redux Toolkit, Zustand, MobX | Vite/Rsbuild Custom |
| **Forms** | React Hook Form, Formik | Vite/Rsbuild Custom |
| **Animation** | Motion, React Spring, React Transition Group | Vite/Rsbuild Custom |
| **Drag and drop** | React DnD, dnd kit | Vite/Rsbuild Custom |
| **UI libraries** | Ant Design, Bootstrap, MUI, Chakra UI, Mantine | Vite/Rsbuild Custom |
| **Utilities** | React Icons, React Toastify, TanStack Table, React Select, React Helmet Async, react-i18next, Storybook | Vite/Rsbuild Custom |

## Interactive Flow

All questions come first. You then review your answers, and can change any of them before anything is created:

```
? Review your choices. Select one to change it, or create the project:
❯ ✅ Create project
  ──────────────
  Framework: Vite + React (Frontend)
  Setup: 🚀 Starter - Minimal setup (React + CSS)
  Project name: my-app
  TypeScript: Yes
  ──────────────
  ❌ Cancel
```

## After Project Creation

```bash
cd my-app
npm install       # Already done for Next.js
npm run dev
```

| Framework | URL |
|-----------|-----|
| Vite + React | http://localhost:5173 |
| All others | http://localhost:3000 |

## Why Build App With?

- **Official** — Projects start from each framework's own CLI
- **Tested** — A smoke test generates, installs and builds real projects for every framework
- **Reversible** — Review and change your answers before anything is created
- **Secure** — Path traversal prevention and command injection guards

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## License

MIT — see [LICENSE](LICENSE) for details.

## Support

- Issues: [GitHub Issues](https://github.com/imnayakshubham/build-app-with/issues)
- Discussions: [GitHub Discussions](https://github.com/imnayakshubham/build-app-with/discussions)
