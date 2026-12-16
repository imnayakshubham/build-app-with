import fs from 'fs-extra';
import { FEATURE_PACKAGES, DEV_DEPENDENCIES, VITE_PRESETS } from '#src/constants/vite-features.js';
import { version } from '#src/registry/versions.js';
import { safePathJoin } from '#src/utils/path-security.js';

// Tailwind is absent because each generator sets it up with its config.
const CSS_PACKAGES = {
  bootstrap: ['bootstrap'],
  mui: ['@mui/material', '@emotion/react', '@emotion/styled'],
  chakra: ['@chakra-ui/react', '@emotion/react'],
  mantine: ['@mantine/core', '@mantine/hooks'],
  'styled-components': ['styled-components']
};

const REACT_AUTH_PACKAGES = {
  clerk: ['@clerk/react'],
  auth0: ['@auth0/auth0-react'],
  'firebase-auth': ['firebase']
};

const NEXT_AUTH_PACKAGES = {
  clerk: ['@clerk/nextjs'],
  'better-auth': ['better-auth'],
  auth0: ['@auth0/nextjs-auth0'],
  'firebase-auth': ['firebase']
};

function selectedFeatures(answers) {
  return [
    answers.routing,
    answers.stateMgmt,
    answers.forms,
    answers.animations,
    answers.dragDrop,
    answers.uiLibs,
    answers.utilities
  ].flat().filter(Boolean);
}

export function getOverlayDependencies(answers) {
  const dependencies = {};
  const devDependencies = {};

  const add = (names = []) => {
    for (const name of names) {
      const target = DEV_DEPENDENCIES.has(name) ? devDependencies : dependencies;
      target[name] = version(name);
    }
  };

  add(CSS_PACKAGES[answers.cssFramework]);

  const authPackages = answers.framework === 'nextjs' ? NEXT_AUTH_PACKAGES : REACT_AUTH_PACKAGES;
  add(authPackages[answers.authStrategy]);

  if (answers.framework !== 'nextjs' && answers.vitePreset !== VITE_PRESETS.STARTER) {
    add(['@tanstack/react-query', '@tanstack/react-query-devtools', 'axios']);
  }

  for (const feature of selectedFeatures(answers)) {
    add(FEATURE_PACKAGES[feature] ?? CSS_PACKAGES[feature]);
  }

  if (answers.framework === 'rsbuild-react' && devDependencies['@storybook/react-vite']) {
    delete devDependencies['@storybook/react-vite'];
    add(['storybook-builder-rsbuild']);
  }

  return { dependencies, devDependencies };
}

export async function mergeDependencies(projectPath, { dependencies = {}, devDependencies = {} }) {
  const pkgPath = safePathJoin(projectPath, 'package.json');
  const pkg = await fs.readJSON(pkgPath);

  pkg.dependencies = { ...pkg.dependencies, ...dependencies };
  pkg.devDependencies = { ...pkg.devDependencies, ...devDependencies };

  await fs.writeJSON(pkgPath, pkg, { spaces: 2 });
}

export async function addSelectedPackages(answers, projectPath) {
  await mergeDependencies(projectPath, getOverlayDependencies(answers));
}
