import fs from 'fs-extra';
import { addSelectedPackages, mergeDependencies } from '#src/generators/overlay-dependencies.js';
import { versionsFor } from '#src/registry/versions.js';
import { viteArgs } from '#src/utils/scaffolder-args.js';
import { secureExec } from '#src/utils/secure-exec.js';
import { safePathJoin } from '#src/utils/path-security.js';

export async function createViteBase(answers) {
  await secureExec('npx', viteArgs(answers.projectName, {
    typescript: answers.typescript
  }));
}

export async function customizeViteProject(answers, projectPath) {
  await addSelectedPackages(answers, projectPath);

  if (answers.cssFramework === 'tailwind') {
    await addTailwind(projectPath, answers);
  }
}

async function addTailwind(projectPath, answers) {
  await mergeDependencies(projectPath, {
    devDependencies: versionsFor(['tailwindcss', '@tailwindcss/vite'])
  });

  const configPath = safePathJoin(projectPath, answers.typescript ? 'vite.config.ts' : 'vite.config.js');
  const config = await fs.readFile(configPath, 'utf8');
  const updated = config
    .replace(/(import react from '@vitejs\/plugin-react'\n)/, "$1import tailwindcss from '@tailwindcss/vite'\n")
    .replace('plugins: [react()]', 'plugins: [react(), tailwindcss()]');

  if (!updated.includes("from '@tailwindcss/vite'") || !updated.includes('tailwindcss()')) {
    throw new Error('Could not add Tailwind: the create-vite config has an unexpected format');
  }
  await fs.writeFile(configPath, updated);

  const cssPath = safePathJoin(projectPath, 'src', 'index.css');
  const css = await fs.readFile(cssPath, 'utf8');
  await fs.writeFile(cssPath, `@import "tailwindcss";\n\n${css}`);
}
