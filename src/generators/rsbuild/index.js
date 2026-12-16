import { rsbuildArgs } from '#src/utils/scaffolder-args.js';
import { secureExec } from '#src/utils/secure-exec.js';

export async function createRsbuildBase(answers) {
  await secureExec('npx', rsbuildArgs(answers.projectName, {
    typescript: answers.typescript,
    tailwind: answers.cssFramework === 'tailwind'
  }));
}
