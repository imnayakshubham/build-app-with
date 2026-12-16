import { interruptSignal } from '#src/core/interrupt.js';
import { logger } from '#src/core/logger.js';
import { addSelectedPackages } from '#src/generators/overlay-dependencies.js';
import { nextArgs } from '#src/utils/scaffolder-args.js';
import { secureExec } from '#src/utils/secure-exec.js';

const INSTALL_TIMEOUT_MS = 600000;

export async function createNextBase(answers) {
  await secureExec('npx', nextArgs(answers.projectName, {
    typescript: answers.typescript,
    tailwind: answers.cssFramework === 'tailwind'
  }));
}

export async function customizeNextProject(answers, projectPath) {
  await addSelectedPackages(answers, projectPath);

  try {
    await secureExec('npm', ['install'], { cwd: projectPath, timeout: INSTALL_TIMEOUT_MS });
  } catch (error) {
    if (interruptSignal.aborted) throw error;
    logger.warning('Dependencies could not be installed. Run "npm install" in the project folder.');
  }
}
