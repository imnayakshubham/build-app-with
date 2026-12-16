import { fastifyArgs } from '#src/utils/scaffolder-args.js';
import { secureExec } from '#src/utils/secure-exec.js';

export async function createFastifyBase(answers) {
  await secureExec('npx', fastifyArgs(answers.projectName, { typescript: answers.typescript }));
}
