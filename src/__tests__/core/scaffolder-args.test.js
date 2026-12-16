/**
 * The argv we build for each scaffolder must pass our own validator, and the
 * validator must reject arguments the upstream CLIs no longer accept.
 *
 * These two lived in separate files before, with separate ideas of what was
 * legal — which is how `--template react-swc-ts` stayed in the builder for
 * months after create-vite v9 removed that template.
 */

import {
    sanitizeViteArgs,
    sanitizeRsbuildArgs,
    sanitizeNextJSArgs,
    sanitizeFastifyArgs,
    validateCommandArgs,
    validatePackageName,
    splitPackageSpec
} from '#src/utils/secure-exec.js';
import { SCAFFOLDERS } from '#src/registry/versions.js';

describe('scaffolder argv builders', () => {
    const cases = [
        ['vite (ts)', () => sanitizeViteArgs('my-app', { typescript: true })],
        ['vite (js)', () => sanitizeViteArgs('my-app', { typescript: false })],
        ['vite (overwrite + eslint)', () => sanitizeViteArgs('my-app', { typescript: true, overwrite: true, eslint: true })],
        ['rsbuild (ts)', () => sanitizeRsbuildArgs('my-app', { typescript: true })],
        ['rsbuild (js)', () => sanitizeRsbuildArgs('my-app', { typescript: false })],
        ['next', () => sanitizeNextJSArgs('my-app', { useAppRouter: true, useSrcDir: true, typescript: true, tailwind: true, eslint: true, importAlias: '@/*' })],
        ['fastify (ts)', () => sanitizeFastifyArgs('my-app', { typescript: true })],
        ['fastify (js)', () => sanitizeFastifyArgs('my-app', { typescript: false })]
    ];

    it.each(cases)('%s produces argv that passes validation', (_label, build) => {
        expect(validateCommandArgs('npx', build())).toBe(true);
    });

    it.each(cases)('%s pins the scaffolder version', (_label, build) => {
        const [, spec] = build(); // after the leading '-y'
        expect(spec).toMatch(/@\d+\.\d+\.\d+$/);
        expect(Object.values(SCAFFOLDERS)).toContain(spec);
    });

    it('passes -y so npx never prompts to install the scaffolder', () => {
        for (const [, build] of cases) {
            expect(build()[0]).toBe('-y');
        }
    });

    describe('create-vite', () => {
        it('never emits a template removed in v9', () => {
            const argv = sanitizeViteArgs('my-app', { typescript: true, swc: true });
            expect(argv).not.toContain('react-swc-ts');
            expect(argv).not.toContain('react-swc');
        });

        it('forces non-interactive mode', () => {
            // create-vite prompts whenever a TTY is attached, and stdio is
            // piped — without this the scaffold hangs until the timeout.
            expect(sanitizeViteArgs('my-app', {})).toContain('--no-interactive');
        });

        it('skips install so dependencies are installed once at the end', () => {
            expect(sanitizeViteArgs('my-app', {})).toContain('--no-immediate');
        });
    });

    describe('create-rsbuild', () => {
        it('uses react-js / react-ts, not react', () => {
            expect(sanitizeRsbuildArgs('my-app', { typescript: false })).toContain('react-js');
            expect(sanitizeRsbuildArgs('my-app', { typescript: true })).toContain('react-ts');
            expect(sanitizeRsbuildArgs('my-app', { typescript: false })).not.toContain('react');
        });
    });

    describe('create-next-app', () => {
        it('always passes --yes', () => {
            // Passing a related flag does not suppress unrelated prompts
            // (vercel/next.js#62494, closed as "not planned").
            expect(sanitizeNextJSArgs('my-app', {})).toContain('--yes');
        });

        it('does not skip install or git unless asked', () => {
            const argv = sanitizeNextJSArgs('my-app', {});
            expect(argv).not.toContain('--skip-install');
            expect(argv).not.toContain('--disable-git');
        });
    });

    describe('fastify-cli', () => {
        it('selects the language template', () => {
            expect(sanitizeFastifyArgs('my-app', { typescript: true })).toContain('--lang=ts');
            expect(sanitizeFastifyArgs('my-app', { typescript: false })).toContain('--esm');
        });
    });
});

describe('validateCommandArgs rejects invalid scaffolder arguments', () => {
    const rejected = [
        ['a template removed upstream', ['-y', 'create-vite@9.1.2', 'app', '--template', 'react-swc-ts']],
        ['an invalid rsbuild template', ['-y', 'create-rsbuild@2.1.9', '-d', 'app', '-t', 'react']],
        ['an unknown scaffolder', ['-y', 'evil-pkg@1.0.0', 'app']],
        ['shell metacharacters', ['-y', 'create-vite@9.1.2', 'app;rm -rf /']],
        ['a traversing import alias', ['-y', 'create-next-app@16.2.12', 'app', '--import-alias', '../../etc']],
        ['an unknown flag', ['-y', 'create-vite@9.1.2', 'app', '--exec', 'x']],
        ['fastify without a subcommand', ['-y', 'fastify-cli@8.0.0', 'app', '--lang=ts']],
        ['an unsupported fastify language', ['-y', 'fastify-cli@8.0.0', 'generate', 'app', '--lang=ruby']],
        ['a tool outside the rsbuild allowlist', ['-y', 'create-rsbuild@2.1.9', '-d', 'app', '-t', 'react-ts', '--tools', 'eslint,curl']]
    ];

    it.each(rejected)('rejects %s', (_label, argv) => {
        expect(validateCommandArgs('npx', argv)).toBe(false);
    });

    it('accepts an exact version pin as well as @latest', () => {
        expect(validateCommandArgs('npx', ['-y', 'create-vite@9.1.2', 'app', '--no-interactive'])).toBe(true);
        expect(validateCommandArgs('npx', ['-y', 'create-vite@latest', 'app', '--no-interactive'])).toBe(true);
        expect(validateCommandArgs('npx', ['-y', 'create-vite@9.1.2.4', 'app'])).toBe(false);
    });
});

describe('package spec handling', () => {
    it.each([
        ['@clerk/nextjs', ['@clerk/nextjs', '']],
        ['react@^19.2.8', ['react', '^19.2.8']],
        ['@scope/pkg@1.2.3', ['@scope/pkg', '1.2.3']],
        ['react', ['react', '']]
    ])('splits %s correctly', (spec, expected) => {
        expect(splitPackageSpec(spec)).toEqual(expected);
    });

    it('accepts scoped packages for install', () => {
        // A naive split('@')[0] yields '' for a scoped name, which failed
        // validation and blocked every scoped dependency.
        expect(
            validateCommandArgs('npm', ['install', '@clerk/nextjs', '@tanstack/react-query@^5.0.0'])
        ).toBe(true);
    });

    it('blocks prototype-pollution names without blocking lookalikes', () => {
        expect(validatePackageName('constructor')).toBe(false);
        expect(validatePackageName('__proto__')).toBe(false);
        expect(validatePackageName('constructor-tools')).toBe(true);
        expect(validatePackageName('@scope/prototype-utils')).toBe(true);
    });
});
