#!/usr/bin/env node
// Generates real projects with no mocks. Usage: node scripts/smoke-test.js [name filter...]

import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execa } from 'execa';
import { generateApp } from '../src/create-app.js';

const CSS_OPTIONS = ['tailwind', 'bootstrap', 'mui', 'chakra', 'mantine', 'styled-components', 'vanilla'];

const ALL_FEATURES = {
    routing: ['react-router'],
    forms: ['hook-form', 'formik'],
    animations: ['motion', 'react-spring', 'react-transition-group'],
    dragDrop: ['react-dnd', 'dnd-kit'],
    uiLibs: ['ant-design', 'bootstrap', 'mui', 'chakra', 'mantine'],
    utilities: ['react-icons', 'react-toastify', 'react-table', 'react-select', 'react-helmet', 'react-i18next', 'storybook']
};

const TAILWIND_PROBE = 'pt-[123px]';

function reactCases(prefix, framework) {
    return {
        [`${prefix}-starter`]: { framework, vitePreset: 'starter' },
        ...Object.fromEntries(CSS_OPTIONS.map((cssFramework) =>
            [`${prefix}-standard-${cssFramework}`, { framework, vitePreset: 'standard', cssFramework }])),
        [`${prefix}-full`]: { framework, vitePreset: 'full', cssFramework: 'tailwind' },
        ...Object.fromEntries([['redux', 'clerk'], ['mobx', 'auth0'], ['zustand', 'firebase-auth']].map(([stateMgmt, authStrategy]) =>
            [`${prefix}-custom-${stateMgmt}`, { framework, vitePreset: 'custom', cssFramework: 'tailwind', stateMgmt, authStrategy, ...ALL_FEATURES }]))
    };
}

const CASES = {
    ...reactCases('vite', 'vite-react'),
    'vite-js': { framework: 'vite-react', vitePreset: 'standard', typescript: false, cssFramework: 'tailwind' },
    ...reactCases('rsbuild', 'rsbuild-react'),
    'rsbuild-js': { framework: 'rsbuild-react', vitePreset: 'standard', typescript: false, cssFramework: 'tailwind' },
    'next-default': { framework: 'nextjs', setupType: 'default' },
    ...Object.fromEntries(CSS_OPTIONS.map((cssFramework) =>
        [`next-${cssFramework}`, { framework: 'nextjs', setupType: 'customize', cssFramework }])),
    ...Object.fromEntries(['clerk', 'better-auth', 'auth0', 'firebase-auth'].map((authStrategy) =>
        [`next-auth-${authStrategy}`, { framework: 'nextjs', setupType: 'customize', cssFramework: 'tailwind', authStrategy }])),
    'next-js': { framework: 'nextjs', setupType: 'customize', typescript: false, cssFramework: 'tailwind' },
    'express-ts': { framework: 'express' },
    'express-js': { framework: 'express', typescript: false },
    'fastify-ts': { framework: 'fastify' },
    'fastify-js': { framework: 'fastify', typescript: false }
};

const SERVERS = {
    express: { route: '/health', expected: 'ok' },
    fastify: { route: '/', expected: 'root' }
};

async function exists(file) {
    return fs.access(file).then(() => true, () => false);
}

function freePort() {
    return new Promise((resolve, reject) => {
        const server = net.createServer();
        server.once('error', reject);
        server.listen(0, () => {
            const { port } = server.address();
            server.close(() => resolve(port));
        });
    });
}

async function addTailwindProbe(dir, answers) {
    const isNext = answers.framework === 'nextjs';
    const isJs = answers.typescript === false;
    const file = isNext ? `src/app/page.${isJs ? 'js' : 'tsx'}` : `src/App.${isJs ? 'jsx' : 'tsx'}`;
    // A comment is enough: Tailwind scans source files as plain text.
    await fs.appendFile(path.join(dir, file), `\n// ${TAILWIND_PROBE}\n`);
}

async function assertTailwindBuilt(dir, answers) {
    const out = path.join(dir, answers.framework === 'nextjs' ? '.next/static' : 'dist');
    const files = (await fs.readdir(out, { recursive: true })).filter((file) => file.endsWith('.css'));
    const css = await Promise.all(files.map((file) => fs.readFile(path.join(out, file), 'utf8')));
    if (!css.some((content) => /padding-top:\s*123px/.test(content))) {
        throw new Error('Tailwind did not generate CSS for a class used in the source');
    }
}

async function assertServerResponds(dir, { route, expected }) {
    const port = await freePort();
    const child = spawn('npm', ['start'], {
        cwd: dir,
        detached: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, PORT: String(port), FASTIFY_PORT: String(port) }
    });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });

    try {
        for (let attempt = 0; attempt < 60; attempt++) {
            await new Promise((resolve) => setTimeout(resolve, 500));
            if (child.exitCode !== null) break;
            const response = await fetch(`http://localhost:${port}${route}`).catch(() => null);
            if (!response) continue;
            const body = await response.text();
            if (response.ok && body.includes(expected)) return;
            throw new Error(`Unexpected response ${response.status}: ${body}`);
        }
        throw new Error(`Server did not respond:\n${output}`);
    } finally {
        if (child.exitCode === null) process.kill(-child.pid, 'SIGTERM');
    }
}

async function runCase(name, answers) {
    const { projectPath: dir } = await generateApp({ projectName: name, ...answers });
    const run = (...args) => execa('npm', args, { cwd: dir, all: true, env: { CI: 'true' } });

    const isTypeScript = answers.typescript !== false;
    if (await exists(path.join(dir, 'tsconfig.json')) !== isTypeScript) {
        throw new Error(`Expected a ${isTypeScript ? 'TypeScript' : 'JavaScript'} project`);
    }

    const usesTailwind = answers.cssFramework === 'tailwind' || name === 'next-default';
    if (usesTailwind) await addTailwindProbe(dir, answers);

    await run('install', '--no-audit', '--no-fund');
    const { scripts } = JSON.parse(await fs.readFile(path.join(dir, 'package.json'), 'utf8'));
    if (!scripts.dev) throw new Error('Project has no dev script');
    const isJsBackend = Boolean(SERVERS[answers.framework]) && !isTypeScript;
    if (!isJsBackend) await run('run', answers.framework === 'fastify' ? 'build:ts' : 'build');
    // Rsbuild's build does not type-check.
    if (answers.framework === 'rsbuild-react' && isTypeScript) await execa('npx', ['tsc', '--noEmit'], { cwd: dir, all: true });

    if (usesTailwind) await assertTailwindBuilt(dir, answers);
    if (SERVERS[answers.framework]) await assertServerResponds(dir, SERVERS[answers.framework]);

    await fs.rm(dir, { recursive: true, force: true });
}

const filters = process.argv.slice(2);
const selected = Object.entries(CASES)
    .filter(([name]) => filters.length === 0 || filters.some((filter) => name.includes(filter)));
if (selected.length === 0) {
    console.error(`No case matches: ${filters.join(', ')}`);
    process.exit(2);
}

const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'build-app-with-smoke-'));
process.chdir(workDir);

const failures = [];
for (const [name, answers] of selected) {
    const started = Date.now();
    try {
        await runCase(name, answers);
        console.log(`PASS ${name} (${Math.round((Date.now() - started) / 1000)}s)`);
    } catch (error) {
        failures.push(name);
        console.error(`FAIL ${name}\n${String(error.all || error.stack).split('\n').slice(-40).join('\n')}`);
    }
}

console.log(`\n${selected.length - failures.length}/${selected.length} passed`);
if (failures.length > 0) {
    console.error(`Failed: ${failures.join(', ')}\nProjects kept in ${workDir}`);
    process.exit(1);
}
process.chdir(os.tmpdir());
await fs.rm(workDir, { recursive: true, force: true });
