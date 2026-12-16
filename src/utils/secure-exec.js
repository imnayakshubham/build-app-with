/**
 * Secure command execution utilities to prevent command injection
 */

import { execa } from 'execa';
import { logger } from '#src/core/logger.js';
import { SCAFFOLDERS } from '#src/registry/versions.js';
import { sanitizeSensitiveData } from './security.js';

/**
 * Allowed commands and their acceptable argument patterns
 */
const ALLOWED_COMMANDS = {
    npm: {
        allowedCommands: ['install', 'uninstall', 'ci', 'list', 'view', 'version'],
        allowedFlags: [
            '--save-dev',
            '--global',
            '--save',
            '--no-save',
            '--production',
            '--no-audit',
            '--no-fund',
            '--ignore-scripts',
            '--silent',
            '--quiet'
        ]
    },
    bun: {
        allowedCommands: ['install', 'add', 'remove', 'info', 'pm'],
        allowedFlags: ['--dev', '--global', '--production', '--silent']
    },
    git: {
        allowedCommands: ['init', 'add', 'commit', 'checkout'],
        allowedFlags: ['--quiet', '--initial-branch', '-m', '-A', '--no-verify']
    },
    yarn: {
        allowedCommands: ['install', 'add', 'remove', 'info', 'list'],
        allowedFlags: [
            '--dev',
            '--global',
            '--save',
            '--production',
            '--silent',
            '--no-lockfile'
        ]
    },
    pnpm: {
        allowedCommands: ['install', 'add', 'remove', 'info', 'list'],
        allowedFlags: [
            '--save-dev',
            '--global',
            '--save',
            '--production',
            '--silent'
        ]
    },
    npx: {
        // Scaffolder specs are matched by pattern rather than a literal list so
        // that exact pins (create-vite@9.1.2) are accepted alongside @latest.
        // See SCAFFOLDER_SPEC below.
        allowedCommands: [],
        allowedFlags: [
            '--version', '--help',
            // Next.js creation flags
            '--app', '--src-dir', '--typescript', '--js',
            '--tailwind', '--no-tailwind', '--eslint', '--no-eslint',
            '--import-alias',
            // Vite creation flags
            '--template'
        ]
    },
    node: {
        allowedCommands: [],
        allowedFlags: ['--version', '--help']
    }
};

/**
 * Scaffolders we are allowed to invoke through npx, and the package spec forms
 * we accept: bare, @latest, or an exact version pin.
 *
 * Pinning matters: create-vite v9.0.0 removed the `react-swc` templates, so an
 * unpinned scaffolder can silently invalidate arguments we built for it.
 */
const ALLOWED_SCAFFOLDERS = ['create-vite', 'create-next-app', 'create-rsbuild', 'fastify-cli'];
const SCAFFOLDER_SPEC = new RegExp(
    `^(${ALLOWED_SCAFFOLDERS.join('|')})(@latest|@\\d+\\.\\d+\\.\\d+)?$`
);

/**
 * @param {string} spec e.g. 'create-vite@9.1.2'
 * @returns {string|null} the scaffolder name, or null if not allowed
 */
function scaffolderFromSpec(spec) {
    const match = SCAFFOLDER_SPEC.exec(spec);
    return match ? match[1] : null;
}

/**
 * Validate package name format to prevent injection
 * @param {string} packageName - Package name to validate
 * @returns {boolean} True if package name is valid
 */
export function validatePackageName(packageName) {
    if (!packageName || typeof packageName !== 'string') {
        return false;
    }

    // npm package name rules:
    // - can contain lowercase letters, numbers, hyphens, underscores, periods, and forward slashes
    // - must be less than 214 characters
    // - cannot start with . or _
    // - scoped packages: @scope/package-name
    const validNamePattern = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/i;

    if (!validNamePattern.test(packageName)) {
        return false;
    }

    // Check length
    if (packageName.length > 214) {
        return false;
    }

    // Prevent malicious patterns
    const maliciousPatterns = [
        /[;&|`$(){}[\]<>]/,    // Shell metacharacters
        /\s/,                  // Whitespace
        /\.\./,                // Directory traversal
        /^-/                   // Starts with dash (could be interpreted as flag)
    ];

    for (const pattern of maliciousPatterns) {
        if (pattern.test(packageName)) {
            return false;
        }
    }

    // Prototype pollution: match the unscoped name exactly rather than as a
    // substring, so legitimate packages (e.g. "constructor-tools") still pass.
    const unscoped = packageName.includes('/') ? packageName.split('/').pop() : packageName;
    if (/^(__proto__|constructor|prototype)$/i.test(unscoped)) {
        return false;
    }

    return true;
}

/**
 * Split an npm package spec into [name, version].
 *
 * The `lastIndexOf` + `index > 0` guard is what makes scoped packages work:
 * in "@clerk/nextjs" the only "@" is at index 0, so the whole string is the
 * name. A naive split('@')[0] returns "" here and fails validation.
 *
 * @param {string} spec e.g. 'react@^19.0.0', '@clerk/nextjs', '@scope/pkg@1.2.3'
 * @returns {[string, string]} [name, version] — version is '' when absent
 */
export function splitPackageSpec(spec) {
    const index = spec.lastIndexOf('@');
    return index > 0 ? [spec.slice(0, index), spec.slice(index + 1)] : [spec, ''];
}

/**
 * Validate command arguments to prevent injection
 * @param {string} command - The base command (npm, yarn, etc.)
 * @param {string[]} args - Array of arguments
 * @returns {boolean} True if arguments are safe
 */
export function validateCommandArgs(command, args) {
    const config = ALLOWED_COMMANDS[command];
    if (!config) {
        logger.error(`Command "${command}" is not in the allowlist`);
        return false;
    }

    // Special handling for npx commands
    if (command === 'npx' && args.length > 0) {
        // `-y` tells npx to install the scaffolder without prompting, which is
        // required for non-interactive runs. Skip it to find the package spec.
        const specIndex = args[0] === '-y' ? 1 : 0;
        const spec = args[specIndex];
        const scaffolder = spec ? scaffolderFromSpec(spec) : null;

        if (!scaffolder) {
            logger.error(`NPX command not in allowlist: ${spec}`);
            return false;
        }

        return validateScaffolderArgs(scaffolder, args.slice(specIndex + 1));
    }

    for (const arg of args) {
        if (!arg || typeof arg !== 'string') {
            return false;
        }

        // Check for shell metacharacters
        if (/[;&|`$(){}[\]<>\\]/.test(arg)) {
            logger.error(`Argument contains shell metacharacters: ${arg}`);
            return false;
        }

        // Validate package names (for install/add commands)
        if (['install', 'add'].includes(args[0]) && arg !== args[0] && !config.allowedFlags.includes(arg)) {
            const [name] = splitPackageSpec(arg);
            if (!validatePackageName(name)) {
                logger.error(`Invalid package name: ${arg}`);
                return false;
            }
        }

        // Validate flags (skip for npx as it's handled above)
        if (command !== 'npx' && arg.startsWith('-') && !config.allowedFlags.includes(arg)) {
            logger.error(`Flag not in allowlist: ${arg}`);
            return false;
        }
    }

    return true;
}

/**
 * Per-scaffolder argument rules.
 *
 * One table instead of a near-identical validator per scaffolder: the three
 * original functions differed only in their flag list and template list, and
 * that duplication is how `react-swc-ts` stayed valid here for months after
 * create-vite v9 removed it.
 *
 * `flags`  — accepted flags, including negated forms.
 * `values` — flags that consume the following argument, mapped to either a list
 *            of allowed values or a predicate.
 * `subcommands` — required leading positional (fastify-cli's `generate`).
 */
const SCAFFOLDER_RULES = {
    'create-vite': {
        flags: [
            '-t', '--template',
            '--interactive', '--no-interactive',
            '-i', '--immediate', '--no-immediate',
            '--overwrite',
            '--eslint', '--no-eslint',
            '--help', '-h'
        ],
        // `react-swc` and `react-swc-ts` were removed in create-vite v9.0.0.
        values: {
            '-t': ['react', 'react-ts', 'react-compiler', 'react-compiler-ts'],
            '--template': ['react', 'react-ts', 'react-compiler', 'react-compiler-ts']
        }
    },

    'create-next-app': {
        flags: [
            '--yes',
            '--ts', '--typescript', '--js', '--javascript',
            '--app', '--api', '--src-dir', '--no-src-dir',
            '--tailwind', '--no-tailwind',
            '--eslint', '--no-eslint', '--biome', '--no-linter',
            '--react-compiler',
            '--turbopack', '--webpack',
            '--empty',
            '--import-alias',
            '--skip-install', '--disable-git',
            '--agents-md', '--no-agents-md',
            '--use-npm', '--use-pnpm', '--use-yarn', '--use-bun',
            '--help', '-h'
        ],
        // The only alias we ever pass is the Next.js default.
        values: {
            '--import-alias': (value) => value === '@/*'
        }
    },

    'create-rsbuild': {
        flags: [
            '-d', '--dir',
            '-t', '--template',
            '--tools', '--skill',
            '--override',
            '--packageName', '--template-version',
            '--help', '-h'
        ],
        values: {
            '-d': (value) => /^[a-zA-Z0-9-_.]+$/.test(value),
            '--dir': (value) => /^[a-zA-Z0-9-_.]+$/.test(value),
            // Rsbuild templates are `react-js` / `react-ts`, not `react`.
            '-t': ['react-js', 'react-ts'],
            '--template': ['react-js', 'react-ts'],
            '--tools': (value) =>
                value
                    .split(',')
                    .every((tool) =>
                        ['react-compiler', 'rstest', 'eslint', 'rslint', 'biome', 'prettier', 'tailwindcss', 'storybook'].includes(tool)
                    ),
            '--packageName': (value) => validatePackageName(value),
            '--template-version': (value) => /^[a-zA-Z0-9-_.@^~]+$/.test(value)
        }
    },

    'fastify-cli': {
        subcommands: ['generate'],
        flags: [
            '--esm',
            '--lang', '--standardlint', '--integrate',
            '--help', '-h'
        ],
        values: {
            '--lang': ['ts', 'typescript', 'js', 'javascript']
        }
    }
};

/**
 * Validate the arguments passed to a scaffolder invoked through npx.
 *
 * @param {string} scaffolder key into SCAFFOLDER_RULES
 * @param {string[]} args arguments following the package spec
 * @returns {boolean}
 */
function validateScaffolderArgs(scaffolder, args) {
    const rules = SCAFFOLDER_RULES[scaffolder];
    if (!rules) {
        logger.error(`No argument rules for scaffolder: ${scaffolder}`);
        return false;
    }

    let seenSubcommand = false;

    for (let i = 0; i < args.length; i++) {
        const arg = args[i];

        if (!arg || typeof arg !== 'string') {
            logger.error(`Invalid argument for ${scaffolder}`);
            return false;
        }

        if (/[;&|`$(){}[\]<>\\]/.test(arg)) {
            logger.error(`Argument contains shell metacharacters: ${arg}`);
            return false;
        }

        if (!arg.startsWith('-')) {
            // A required subcommand must come before any positional argument.
            if (rules.subcommands && !seenSubcommand) {
                if (!rules.subcommands.includes(arg)) {
                    logger.error(`Unknown ${scaffolder} subcommand: ${arg}`);
                    return false;
                }
                seenSubcommand = true;
                continue;
            }

            // Otherwise it is the target directory / project name.
            if (arg !== '.' && !/^[a-zA-Z0-9-_]+$/.test(arg)) {
                logger.error(`Invalid project name: ${arg}`);
                return false;
            }
            continue;
        }

        // Flags may carry their value inline as `--lang=ts`.
        const [flag, inlineValue] = arg.includes('=')
            ? [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)]
            : [arg, null];

        if (!rules.flags.includes(flag)) {
            logger.error(`Flag not in allowlist for ${scaffolder}: ${flag}`);
            return false;
        }

        const rule = rules.values?.[flag];
        if (!rule) {
            continue;
        }

        // The value is either inline (--lang=ts) or the next argument.
        const value = inlineValue !== null ? inlineValue : args[i + 1];
        if (value === undefined) {
            logger.error(`Flag ${flag} requires a value`);
            return false;
        }

        const ok = Array.isArray(rule) ? rule.includes(value) : rule(value);
        if (!ok) {
            logger.error(`Invalid value for ${flag}: ${value}`);
            return false;
        }

        if (inlineValue === null) {
            i++; // consume the value
        }
    }

    if (rules.subcommands && !seenSubcommand) {
        logger.error(`${scaffolder} requires one of: ${rules.subcommands.join(', ')}`);
        return false;
    }

    return true;
}

/**
 * Validate and sanitize Rsbuild project creation arguments
 * @param {string} projectName - Project name
 * @param {Object} options - Rsbuild options
 * @returns {string[]} Sanitized arguments array
 */
export function sanitizeRsbuildArgs(projectName, options = {}) {
    const sanitizedName = sanitizeProjectName(projectName);

    // Rsbuild's React templates are `react-js` / `react-ts` — plain `react`
    // is not a valid template and the scaffold fails.
    return [
        '-y',
        SCAFFOLDERS['create-rsbuild'],
        '-d', sanitizedName,
        '-t', options.typescript === false ? 'react-js' : 'react-ts',
        ...(options.overwrite ? ['--override'] : [])
    ];
}

/**
 * Validate and sanitize Vite project creation arguments
 * @param {string} projectName - Project name
 * @param {Object} options - Vite options
 * @returns {string[]} Sanitized arguments array
 */
export function sanitizeViteArgs(projectName, options = {}) {
    const sanitizedName = sanitizeProjectName(projectName);

    // `--no-interactive` is required: create-vite starts an interactive prompt
    // whenever a TTY is attached, and we have one. With stdio 'pipe' that would
    // hang silently until the timeout.
    // `--no-immediate` is create-vite's skip-install, so we can install once at
    // the end instead of per-scaffold.
    return [
        '-y',
        SCAFFOLDERS['create-vite'],
        sanitizedName,
        '--template', options.typescript === false ? 'react' : 'react-ts',
        '--no-interactive',
        '--no-immediate',
        ...(options.overwrite ? ['--overwrite'] : []),
        // create-vite v9 defaults React templates to Oxlint; ESLint is opt-in.
        ...(options.eslint ? ['--eslint'] : [])
    ];
}

/**
 * Sanitize project name for safe filesystem operations
 * @param {string} projectName - Project name to sanitize
 * @returns {string} Sanitized project name
 */
export function sanitizeProjectName(projectName) {
    if (!projectName || typeof projectName !== 'string') {
        throw new Error('Project name must be a non-empty string');
    }

    // Remove any characters that aren't alphanumeric, hyphens, or underscores
    let sanitized = projectName.replace(/[^a-zA-Z0-9-_]/g, '');

    // Ensure it doesn't start with a dot or hyphen
    sanitized = sanitized.replace(/^[.-]+/, '');

    // Ensure it's not empty after sanitization
    if (!sanitized) {
        throw new Error('Project name contains no valid characters');
    }

    // Limit length
    if (sanitized.length > 50) {
        sanitized = sanitized.substring(0, 50);
    }

    return sanitized;
}

/**
 * Securely execute a command with validation
 * @param {string} command - Command to execute
 * @param {string[]} args - Arguments array
 * @param {Object} options - Execution options
 * @returns {Promise} Execution promise
 */
export async function secureExec(command, args = [], options = {}) {
    // Validate command and arguments
    if (!validateCommandArgs(command, args)) {
        throw new Error(`Command "${command}" not in the allowlist`);
    }

    // Set secure defaults
    const secureOptions = {
        timeout: options.timeout || 300000, // 5 minute timeout
        stdio: options.stdio || 'pipe',
        env: {
            ...process.env,
            // Remove potentially dangerous env vars
            NODE_OPTIONS: undefined,
            npm_config_script: undefined,
            npm_config_user_config: undefined,
            // Set safe defaults
            CI: 'true', // Prevent interactive prompts
            // NODE_ENV is inherited, never forced. Forcing 'production' here
            // made npm treat every install as --omit=dev, so devDependencies
            // were written to package.json but never actually installed.
            ...(options.nodeEnv ? { NODE_ENV: options.nodeEnv } : {}),
            ...options.env
        },
        cwd: options.cwd,
        signal: options.signal,
        windowsHide: true // Hide child process window on Windows
    };

    // Log the sanitized command (without sensitive data)
    const sanitizedCommand = `${command} ${args.map(arg =>
        validatePackageName(arg) ? arg : sanitizeSensitiveData(arg)
    ).join(' ')}`;

    logger.debug(`Executing secure command: ${sanitizedCommand}`);

    try {
        const result = await execa(command, args, secureOptions);

        // Sanitize output before logging
        if (result.stdout) {
            logger.debug(`Command output: ${sanitizeSensitiveData(result.stdout)}`);
        }

        return result;
    } catch (error) {
        // Keep the child's output on the error. Dropping stderr made every
        // scaffold failure surface as a bare message with no cause, which is
        // the difference between "create-vite failed" and knowing why.
        const lastLines = (text) =>
            sanitizeSensitiveData(String(text ?? '')).split('\n').slice(-20).join('\n').trim();

        const sanitizedError = new Error(sanitizeSensitiveData(error.message));
        sanitizedError.code = error.code;
        sanitizedError.exitCode = error.exitCode;
        sanitizedError.command = sanitizedCommand;
        sanitizedError.stderr = lastLines(error.stderr);
        sanitizedError.stdout = lastLines(error.stdout);

        logger.error(`Secure command failed: ${sanitizedCommand}`);
        logger.error(`Error: ${sanitizeSensitiveData(error.message)}`);
        if (sanitizedError.stderr) {
            logger.error(sanitizedError.stderr);
        }

        throw sanitizedError;
    }
}

/**
 * Validate and sanitize Next.js project creation arguments
 * @param {string} projectName - Project name
 * @param {Object} options - Next.js options
 * @returns {string[]} Sanitized arguments array
 */
export function sanitizeNextJSArgs(projectName, options = {}) {
    const sanitizedName = sanitizeProjectName(projectName);

    // `--yes` is mandatory. create-next-app does NOT suppress unrelated prompts
    // just because you passed a related flag (vercel/next.js#62494, closed as
    // "not planned"), so without it the scaffold prompts and hangs.
    //
    // Every flag is also passed explicitly, because `--yes` on its own falls
    // back to the user's saved preferences file — which would make our output
    // depend on whatever they picked the last time they ran create-next-app.
    const args = ['-y', SCAFFOLDERS['create-next-app'], sanitizedName, '--yes'];

    const validFlags = {
        '--app': options.useAppRouter === true,
        '--src-dir': options.useSrcDir === true,
        '--typescript': options.typescript === true,
        '--js': options.typescript === false,
        '--tailwind': options.tailwind === true,
        '--no-tailwind': options.tailwind === false,
        '--eslint': options.eslint === true,
        '--no-eslint': options.eslint === false,
        '--turbopack': options.turbopack !== false,
        // Opt-in until the CLI owns installing and git init itself (it does not
        // yet). Turning these on before then leaves the project with no
        // node_modules and no repository.
        '--skip-install': options.skipInstall === true,
        '--disable-git': options.disableGit === true,
        // Do not write AGENTS.md / CLAUDE.md into the user's project uninvited.
        '--no-agents-md': true,
        '--import-alias': options.importAlias
    };

    for (const [flag, condition] of Object.entries(validFlags)) {
        if (condition === true) {
            args.push(flag);
        } else if (typeof condition === 'string' && condition) {
            args.push(flag, condition);
        }
    }

    return args;
}

/**
 * Build the argv for fastify-cli's generator.
 *
 * fastify-cli never installs dependencies, so there is no skip-install flag.
 *
 * @param {string} projectName
 * @param {Object} options
 * @param {boolean} [options.typescript]
 * @returns {string[]}
 */
export function sanitizeFastifyArgs(projectName, options = {}) {
    const sanitizedName = sanitizeProjectName(projectName);

    return [
        '-y',
        SCAFFOLDERS['fastify-cli'],
        'generate',
        sanitizedName,
        // TypeScript template, or ESM JavaScript (the plain JS template is CJS).
        options.typescript === false ? '--esm' : '--lang=ts'
    ];
}