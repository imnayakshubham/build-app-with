import fs from 'fs-extra';
import { cleanUpOnInterrupt, exitIfAbandoned, handleInterrupts, interruptSignal } from './core/interrupt.js';
import { logger, withSpinner } from './core/logger.js';
import { createExpressBase } from './generators/express/index.js';
import { createFastifyBase } from './generators/fastify/index.js';
import { createNextBase, customizeNextProject } from './generators/nextjs/index.js';
import { addSelectedPackages } from './generators/overlay-dependencies.js';
import { createRsbuildBase } from './generators/rsbuild/index.js';
import { createViteBase, customizeViteProject } from './generators/vite/index.js';
import { collectAnswers } from './prompts/collect-answers.js';
import { finalizeAnswers } from './prompts/index.js';
import { successMessage } from './utils/messages.js';
import { generateUniqueProjectPath, safePathJoin } from './utils/path-security.js';

const GENERATORS = {
  'nextjs': { label: 'Next.js', scaffold: createNextBase, customize: customizeNextProject },
  'vite-react': { label: 'Vite', scaffold: createViteBase, customize: customizeViteProject },
  'rsbuild-react': { label: 'Rsbuild', scaffold: createRsbuildBase, customize: addSelectedPackages },
  'express': { label: 'Express', scaffold: createExpressBase },
  'fastify': { label: 'Fastify', scaffold: createFastifyBase }
};

const ENV_IGNORES = ['.env', '.env.local', '.env.development.local', '.env.test.local', '.env.production.local'];

async function scaffoldProject(projectPath, answers) {
  const { label, scaffold } = GENERATORS[answers.framework];

  await withSpinner({
    start: `Creating ${label} project...`,
    success: `${label} project created`,
    failure: `Failed to create ${label} project`
  }, async () => {
    await scaffold(answers, projectPath);
    if (!(await fs.pathExists(safePathJoin(projectPath, 'package.json')))) {
      throw new Error(`The official ${label} CLI finished without creating a project`);
    }
  });
}

async function customizeProject(projectPath, answers) {
  const { customize } = GENERATORS[answers.framework];

  if (customize) {
    await withSpinner({
      start: 'Adding your selections...',
      success: 'Selections added',
      failure: 'Failed to add your selections'
    }, () => customize(answers, projectPath));
  }
  await ensureEnvFiles(projectPath);
}

async function ensureEnvFiles(projectPath) {
  const gitignorePath = safePathJoin(projectPath, '.gitignore');
  const gitignore = await fs.readFile(gitignorePath, 'utf8');
  const lines = gitignore.split('\n').map((line) => line.trim());
  const missing = lines.includes('.env*') ? [] : ENV_IGNORES.filter((entry) => !lines.includes(entry));

  if (missing.length > 0) {
    await fs.writeFile(gitignorePath, `${gitignore.trimEnd()}\n\n# Environment files\n${missing.join('\n')}\n`);
  }
  await fs.ensureFile(safePathJoin(projectPath, '.env'));
}

export async function generateApp(rawAnswers) {
  const { path: projectPath, name } = await generateUniqueProjectPath(rawAnswers.projectName);
  const answers = finalizeAnswers({ ...rawAnswers, projectName: name });

  try {
    await scaffoldProject(projectPath, answers);
    interruptSignal.throwIfAborted();
    await customizeProject(projectPath, answers);
    interruptSignal.throwIfAborted();
  } catch (error) {
    await fs.remove(projectPath);
    throw error;
  }

  return { projectPath, name };
}

export async function createApp(cliProjectName) {
  handleInterrupts();

  try {
    const answers = await exitIfAbandoned(() => collectAnswers(cliProjectName));
    if (!answers) {
      logger.info('Cancelled. Nothing was created.');
      return;
    }

    cleanUpOnInterrupt();
    const { projectPath, name } = await generateApp(answers);
    const isInstalled = await fs.pathExists(safePathJoin(projectPath, 'node_modules'));
    successMessage(name, { isInstalled });
  } catch (error) {
    if (interruptSignal.aborted) {
      logger.info('Interrupted. The unfinished project was removed.');
      process.exit(130);
    }
    logger.error(`Could not create the project: ${error.message}`);
    process.exit(1);
  }
}
