import { execa } from 'execa';
import { interruptSignal } from '#src/core/interrupt.js';
import { logger } from '#src/core/logger.js';
import { SCAFFOLDERS } from '#src/registry/versions.js';

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000;
const ERROR_OUTPUT_LINES = 20;
const PROJECT_NAME = /^[a-zA-Z0-9_-]+$/;

const SCAFFOLDER_RULES = {
    'create-vite': {
        flags: ['--no-interactive', '--no-immediate'],
        options: { '--template': ['react', 'react-ts'] }
    },
    'create-rsbuild': {
        flags: [],
        options: { '-d': PROJECT_NAME, '-t': ['react-js', 'react-ts'], '--tools': ['tailwindcss'] }
    },
    'create-next-app': {
        flags: [
            '--yes', '--typescript', '--js', '--tailwind', '--no-tailwind', '--app', '--src-dir',
            '--eslint', '--turbopack', '--no-agents-md', '--skip-install'
        ],
        options: { '--import-alias': ['@/*'] }
    },
    'fastify-cli': {
        subcommand: 'generate',
        flags: ['--lang=ts', '--esm'],
        options: {}
    },
    'express-generator': {
        flags: ['--no-view', '--git'],
        options: {}
    }
};

const matches = (rule, value) =>
    Array.isArray(rule) ? rule.includes(value) : rule.test(value ?? '');

function areScaffolderArgsAllowed({ subcommand, flags, options }, args) {
    const remaining = [...args];
    if (subcommand && remaining.shift() !== subcommand) return false;

    while (remaining.length > 0) {
        const arg = remaining.shift();
        const isAllowed = options[arg]
            ? matches(options[arg], remaining.shift())
            : flags.includes(arg) || (PROJECT_NAME.test(arg) && !arg.startsWith('-'));
        if (!isAllowed) return false;
    }
    return true;
}

export function isCommandAllowed(command, args) {
    if (command === 'npm') return args.length === 1 && args[0] === 'install';
    if (command !== 'npx') return false;

    const [yes, spec, ...scaffolderArgs] = args;
    const scaffolder = Object.keys(SCAFFOLDERS).find((name) => SCAFFOLDERS[name] === spec);
    return yes === '-y' && scaffolder !== undefined &&
        areScaffolderArgsAllowed(SCAFFOLDER_RULES[scaffolder], scaffolderArgs);
}

function killProcessTree(child) {
    if (process.platform === 'win32') {
        child.kill('SIGKILL');
        return;
    }
    try {
        process.kill(-child.pid, 'SIGKILL');
    } catch (error) {
        if (error.code !== 'ESRCH') throw error;
    }
}

function describeFailure(error) {
    const output = String(error.stderr || error.stdout || '')
        .trim().split('\n').slice(-ERROR_OUTPUT_LINES).join('\n');
    return `${error.shortMessage ?? error.message}\n${output}`.trim();
}

export async function secureExec(command, args, { cwd, timeout = DEFAULT_TIMEOUT_MS } = {}) {
    const commandLine = [command, ...args].join(' ');
    if (!isCommandAllowed(command, args)) {
        throw new Error(`Command not in the allowlist: ${commandLine}`);
    }

    interruptSignal.throwIfAborted();
    logger.debug(`Running: ${commandLine}`);

    const timeoutSignal = AbortSignal.timeout(timeout);
    const stopSignal = AbortSignal.any([interruptSignal, timeoutSignal]);

    const child = execa(command, args, {
        cwd,
        stdin: 'ignore',
        detached: process.platform !== 'win32', // own process group, so the whole tree can be stopped
        windowsHide: true,
        env: { CI: 'true', NODE_OPTIONS: undefined }
    });
    const stop = () => killProcessTree(child);
    stopSignal.addEventListener('abort', stop);
    process.once('exit', stop);

    try {
        return await child;
    } catch (error) {
        interruptSignal.throwIfAborted();
        if (timeoutSignal.aborted) {
            throw new Error(`Timed out after ${timeout / 1000} seconds: ${commandLine}`, { cause: error });
        }
        throw new Error(describeFailure(error), { cause: error });
    } finally {
        stopSignal.removeEventListener('abort', stop);
        process.off('exit', stop);
    }
}
