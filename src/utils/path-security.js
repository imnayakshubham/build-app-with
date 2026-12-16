import path from 'path';
import fs from 'fs-extra';
import { logger } from '#src/core/logger.js';

const MAX_NAME_LENGTH = 50;
const MAX_NAME_ATTEMPTS = 1000;
const VALID_NAME = /^[a-zA-Z0-9]([a-zA-Z0-9_-]*[a-zA-Z0-9])?$/;
const WINDOWS_RESERVED_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

export function validateProjectName(projectName) {
    if (typeof projectName !== 'string' || !projectName.trim()) {
        throw new Error('Project name must be a non-empty string');
    }

    const name = projectName.trim();

    if (name.length > MAX_NAME_LENGTH) {
        throw new Error(`Project name must be ${MAX_NAME_LENGTH} characters or less`);
    }
    if (!VALID_NAME.test(name)) {
        throw new Error('Project name can only contain letters, numbers, hyphens, and underscores, and must start and end with a letter or number');
    }
    if (WINDOWS_RESERVED_NAME.test(name)) {
        throw new Error(`Project name cannot be a reserved system name: ${name}`);
    }

    return name;
}

export function safePathJoin(basePath, ...segments) {
    if (!path.isAbsolute(basePath)) {
        throw new Error('Base path must be absolute');
    }

    for (const segment of segments) {
        if (path.isAbsolute(segment)) {
            throw new Error(`Path segment cannot be absolute: ${segment}`);
        }
    }

    const base = path.resolve(basePath);
    const target = path.resolve(base, ...segments);
    const relative = path.relative(base, target);

    if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
        throw new Error('Path would escape the base directory');
    }

    return target;
}

export async function generateUniqueProjectPath(projectName, basePath = process.cwd()) {
    const requestedName = validateProjectName(projectName);

    for (let attempt = 0; attempt <= MAX_NAME_ATTEMPTS; attempt++) {
        const name = attempt === 0 ? requestedName : `${requestedName}-${attempt}`;
        const projectPath = safePathJoin(basePath, name);

        if (!(await fs.pathExists(projectPath))) {
            if (attempt > 0) {
                logger.warning(`Directory ${requestedName} already exists. Using ${name} instead.`);
            }
            return { path: projectPath, name };
        }
    }

    throw new Error(`Could not find a free directory name for ${requestedName}`);
}
