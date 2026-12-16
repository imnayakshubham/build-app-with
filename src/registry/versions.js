/**
 * Single source of truth for every version string the CLI emits.
 *
 * No other file under src/ should contain a literal package version. When a pin
 * changes, it changes here and nowhere else. `scripts/check-version-drift.js`
 * diffs this file against the npm registry on a schedule.
 *
 * All values verified against the npm registry on 2026-08-02.
 */

/**
 * Package pins used in generated projects. Caret ranges: generated projects are
 * applications, so they also ship a lockfile — the range is the intent, the
 * lockfile is the reproducibility.
 */
export const PINS = {
    // --- React core -------------------------------------------------------
    'react': '^19.2.8',
    'react-dom': '^19.2.8',
    '@types/react': '^19.2.18',
    '@types/react-dom': '^19.2.4',

    // --- Build tooling ----------------------------------------------------
    'vite': '^8.2.0',
    '@vitejs/plugin-react': '^6.0.5',
    '@rsbuild/core': '^2.1.9',
    'next': '^16.2.12',
    'typescript': '^6.0.3',
    '@types/node': '^26.1.2',
    'eslint': '^10.8.0',
    'oxlint': '^1.76.0',
    'prettier': '^3.9.6',
    'vitest': '^4.1.10',

    // --- Styling ----------------------------------------------------------
    'tailwindcss': '^4.3.3',
    '@tailwindcss/vite': '^4.3.3',
    '@tailwindcss/postcss': '^4.3.3',
    'bootstrap': '^5.3.8',
    'react-bootstrap': '^2.10.10',
    '@mui/material': '^9.2.0',
    '@emotion/react': '^11.14.0',
    '@emotion/styled': '^11.14.1',
    '@chakra-ui/react': '^3.36.1',
    '@mantine/core': '^9.5.0',
    '@mantine/hooks': '^9.5.0',
    'antd': '^6.5.3',
    'styled-components': '^6.4.4',

    // shadcn/ui building blocks
    'class-variance-authority': '^0.7.1',
    'clsx': '^2.1.1',
    'tailwind-merge': '^3.6.0',
    'lucide-react': '^1.28.0',
    '@radix-ui/react-slot': '^1.3.3',

    // --- Routing ----------------------------------------------------------
    // v8 is published as `react-router`. `react-router-dom` stopped at v7.
    'react-router': '^8.3.0',

    // --- State management -------------------------------------------------
    'zustand': '^5.0.14',
    '@reduxjs/toolkit': '^2.12.0',
    'react-redux': '^9.3.0',
    'mobx': '^7.0.0',
    'mobx-react-lite': '^5.0.0',

    // --- Forms ------------------------------------------------------------
    'react-hook-form': '^7.84.0',
    'formik': '^2.4.9',
    'zod': '^4.4.3',

    // --- Data fetching ----------------------------------------------------
    '@tanstack/react-query': '^5.101.4',
    '@tanstack/react-query-devtools': '^5.101.4',
    'axios': '^1.19.0',

    // --- Animation --------------------------------------------------------
    'motion': '^12.43.0',
    'react-spring': '^10.0.4',
    'react-transition-group': '^4.4.5',

    // --- Drag and drop ----------------------------------------------------
    '@dnd-kit/core': '^6.3.1',
    'react-dnd': '^16.0.1',
    'react-dnd-html5-backend': '^16.0.1',

    // --- Frontend utilities -----------------------------------------------
    'react-icons': '^5.7.0',
    'react-toastify': '^11.1.0',
    '@tanstack/react-table': '^8.21.3',
    'react-select': '^5.10.2',
    'react-helmet-async': '^3.0.0',
    'react-i18next': '^17.0.11',
    'i18next': '^26.3.6',
    'storybook': '^10.5.5',
    '@storybook/react': '^10.5.5',
    '@storybook/react-vite': '^10.5.5',
    'storybook-builder-rsbuild': '^3.3.4',

    // --- Frontend auth ----------------------------------------------------
    '@clerk/react': '^6.12.10',
    '@auth0/auth0-react': '^2.22.1',
    'firebase': '^12.17.0',

    // --- Backend core -----------------------------------------------------
    'express': '^5.2.1',
    '@types/express': '^5.0.6',
    'fastify': '^5.11.0',

    // --- Backend security -------------------------------------------------
    'helmet': '^8.3.0',
    'cors': '^2.8.6',
    'express-rate-limit': '^8.6.1',
    '@fastify/helmet': '^13.1.0',
    '@fastify/cors': '^11.3.0',
    '@fastify/rate-limit': '^11.2.0',
    '@fastify/jwt': '^10.2.1',

    // --- Backend auth -----------------------------------------------------
    'jsonwebtoken': '^9.0.3',
    'bcryptjs': '^3.0.3',
    'express-session': '^1.19.0',
    'passport': '^0.7.0',
    'passport-local': '^1.0.0',

    // --- Backend logging and middleware -----------------------------------
    'pino': '^10.3.1',
    'pino-http': '^11.0.0',
    'morgan': '^1.11.0',
    'winston': '^3.19.0',
    'express-validator': '^7.3.2',
    'swagger-ui-express': '^5.0.1',
    'cookie-parser': '^1.4.7',
    'compression': '^1.8.1',
    'dotenv': '^17.4.2',

    // --- Databases and ORMs -----------------------------------------------
    'mongoose': '^9.9.1',
    'prisma': '^7.9.1',
    '@prisma/client': '^7.9.1',
    'drizzle-orm': '^0.45.2',
    'sequelize': '^6.37.8',
    'mysql2': '^3.23.2',

    // --- Backend testing --------------------------------------------------
    'jest': '^30.4.2',
    'supertest': '^7.2.2',
    'nodemon': '^3.1.14'
};

/**
 * Pins deliberately held below the registry's `latest`.
 *
 * The drift script reports these as `held` rather than `drifted` so the weekly
 * report stays signal. Without this, a held pin would raise an alert forever.
 */
export const HOLDS = {
    typescript: {
        reason:
            'TypeScript 7 is the native Go port. 6.0.3 is the current stable JS ' +
            'line and is the ceiling ts-blank-space supports (5.1.6 - 6.0.x), ' +
            'which the Express JS/TS template rendering depends on.',
        until: '2026-12-01'
    }
};

/**
 * Scaffolder specs, pinned exactly.
 *
 * These are pinned rather than tracked at @latest because a scaffolder major can
 * silently invalidate our arguments: create-vite v9.0.0 removed the `react-swc`
 * and `react-swc-ts` templates, which is exactly the failure this guards against.
 * The drift script watches these too. `--scaffolder-tag latest` opts out.
 */
export const SCAFFOLDERS = {
    'create-vite': 'create-vite@9.1.2',
    'create-next-app': 'create-next-app@16.2.12',
    'create-rsbuild': 'create-rsbuild@2.1.9',
    'fastify-cli': 'fastify-cli@8.0.0'
};

/**
 * Packages we no longer emit, and what to use instead.
 *
 * Surfaced as a helpful error when a flag or config file still names one, rather
 * than silently installing something dead.
 */
export const REMOVED = {
    'react-router-dom':
        'Stopped at v7. React Router v8 publishes as "react-router" — import from there.',
    'recoil': 'Archived by Meta. Use zustand or jotai.',
    'react-beautiful-dnd':
        'Deprecated by Atlassian (no StrictMode support). Use @dnd-kit/core.',
    'framer-motion': 'Renamed to "motion".',
    'react-helmet': 'Unmaintained. Use react-helmet-async.',
    '@clerk/clerk-react': 'Superseded by @clerk/react (Clerk Core 3).',
    '@types/react-redux': 'react-redux ships its own types since v9.'
};

/**
 * Look up a pin. Throws on unknown names so a typo fails at generation time
 * rather than producing a package.json with an `undefined` version.
 *
 * @param {string} name npm package name
 * @returns {string} semver range, e.g. '^19.2.8'
 */
export function version(name) {
    const pinned = PINS[name];
    if (!pinned) {
        const removed = REMOVED[name];
        throw new Error(
            removed
                ? `Package "${name}" is no longer supported. ${removed}`
                : `No version pinned for "${name}". Add it to src/registry/versions.js.`
        );
    }
    return pinned;
}

/**
 * Build a dependency map from a list of package names.
 *
 * @param {string[]} names
 * @returns {Record<string, string>}
 */
export function versionsFor(names) {
    return Object.fromEntries(names.map((name) => [name, version(name)]));
}
