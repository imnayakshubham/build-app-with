import fs from 'fs-extra';
import { versionsFor } from '#src/registry/versions.js';
import { expressArgs } from '#src/utils/scaffolder-args.js';
import { secureExec } from '#src/utils/secure-exec.js';
import { safePathJoin } from '#src/utils/path-security.js';
import { HEALTH_ROUTE_JS, TYPESCRIPT_FILES, TSCONFIG } from './templates.js';

export async function createExpressBase(answers, projectPath) {
  await secureExec('npx', expressArgs(answers.projectName));
  await (answers.typescript ? convertToTypeScript(projectPath) : modernizeJavaScript(projectPath));
}

async function modernizeJavaScript(projectPath) {
  const pkgPath = safePathJoin(projectPath, 'package.json');
  const pkg = await fs.readJSON(pkgPath);
  pkg.scripts = { dev: 'node --watch ./bin/www', ...pkg.scripts };
  pkg.dependencies = { ...pkg.dependencies, ...versionsFor(['cookie-parser', 'express', 'morgan']) };
  await fs.writeJSON(pkgPath, pkg, { spaces: 2 });

  // With --no-view the generated route still renders a view that does not exist.
  await fs.writeFile(safePathJoin(projectPath, 'routes', 'index.js'), HEALTH_ROUTE_JS);
}

async function convertToTypeScript(projectPath) {
  for (const entry of ['app.js', 'bin', 'routes']) {
    await fs.remove(safePathJoin(projectPath, entry));
  }

  for (const [segments, content] of TYPESCRIPT_FILES) {
    await fs.outputFile(safePathJoin(projectPath, ...segments), content);
  }
  await fs.writeJSON(safePathJoin(projectPath, 'tsconfig.json'), TSCONFIG, { spaces: 2 });

  const pkgPath = safePathJoin(projectPath, 'package.json');
  const { name, version, private: isPrivate } = await fs.readJSON(pkgPath);
  await fs.writeJSON(pkgPath, {
    name,
    version,
    private: isPrivate,
    type: 'module',
    scripts: {
      dev: 'tsx watch src/server.ts',
      build: 'tsc',
      start: 'node dist/server.js'
    },
    dependencies: versionsFor(['cookie-parser', 'express', 'morgan']),
    devDependencies: versionsFor([
      '@types/cookie-parser',
      '@types/express',
      '@types/morgan',
      '@types/node',
      'tsx',
      'typescript'
    ])
  }, { spaces: 2 });

  const gitignorePath = safePathJoin(projectPath, '.gitignore');
  const gitignore = await fs.readFile(gitignorePath, 'utf8');
  await fs.writeFile(gitignorePath, `${gitignore.trimEnd()}\n\n# TypeScript build output\ndist/\n`);
}
