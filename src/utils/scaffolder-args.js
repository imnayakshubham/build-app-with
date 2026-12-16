import { SCAFFOLDERS } from '#src/registry/versions.js';
import { validateProjectName } from './path-security.js';

export function viteArgs(projectName, { typescript }) {
    return [
        '-y', SCAFFOLDERS['create-vite'],
        validateProjectName(projectName),
        '--template', typescript ? 'react-ts' : 'react',
        '--no-interactive',
        '--no-immediate'
    ];
}

export function rsbuildArgs(projectName, { typescript, tailwind }) {
    return [
        '-y', SCAFFOLDERS['create-rsbuild'],
        '-d', validateProjectName(projectName),
        '-t', typescript ? 'react-ts' : 'react-js',
        ...(tailwind ? ['--tools', 'tailwindcss'] : [])
    ];
}

// `--yes` alone reuses the preferences saved on the user's machine, so every option is passed explicitly.
export function nextArgs(projectName, { typescript, tailwind }) {
    return [
        '-y', SCAFFOLDERS['create-next-app'],
        validateProjectName(projectName),
        '--yes',
        typescript ? '--typescript' : '--js',
        tailwind ? '--tailwind' : '--no-tailwind',
        '--app',
        '--src-dir',
        '--eslint',
        '--turbopack',
        '--import-alias', '@/*',
        '--no-agents-md',
        '--skip-install'
    ];
}

export function fastifyArgs(projectName, { typescript }) {
    return [
        '-y', SCAFFOLDERS['fastify-cli'],
        'generate',
        validateProjectName(projectName),
        typescript ? '--lang=ts' : '--esm'
    ];
}

export function expressArgs(projectName) {
    return [
        '-y', SCAFFOLDERS['express-generator'],
        '--no-view',
        '--git',
        validateProjectName(projectName)
    ];
}
