import { FEATURES, FEATURE_PACKAGES, DEV_DEPENDENCIES } from '#src/constants/vite-features.js';
import { version } from '#src/registry/versions.js';

/**
 * CSS framework to package mapping.
 *
 * Tailwind v4 needs the `@tailwindcss/vite` plugin and has no config file.
 * Chakra v3 no longer requires a motion library as a peer.
 */
const CSS_PACKAGES = {
  tailwind: { dev: ['tailwindcss', '@tailwindcss/vite'] },
  bootstrap: { deps: ['bootstrap'] },
  mui: { deps: ['@mui/material', '@emotion/react', '@emotion/styled'] },
  chakra: { deps: ['@chakra-ui/react', '@emotion/react', '@emotion/styled'] },
  mantine: { deps: ['@mantine/core', '@mantine/hooks'] },
  shadcn: {
    deps: ['class-variance-authority', 'clsx', 'tailwind-merge', 'lucide-react'],
    dev: ['tailwindcss', '@tailwindcss/vite']
  },
  'styled-components': { deps: ['styled-components'] }
};

const AUTH_PACKAGES = {
  clerk: ['@clerk/react'],
  auth0: ['@auth0/auth0-react'],
  'firebase-auth': ['firebase']
};

/**
 * Every feature the user selected, flattened across the prompt categories.
 * Each value is a key into FEATURE_PACKAGES.
 */
function selectedFeatures(answers) {
  return [
    ...(Array.isArray(answers.routing) ? answers.routing : []),
    ...(answers.stateMgmt ? [answers.stateMgmt] : []),
    ...(Array.isArray(answers.forms) ? answers.forms : []),
    ...(Array.isArray(answers.animations) ? answers.animations : []),
    ...(Array.isArray(answers.dragDrop) ? answers.dragDrop : []),
    ...(Array.isArray(answers.uiLibs) ? answers.uiLibs : []),
    ...(Array.isArray(answers.utilities) ? answers.utilities : [])
  ];
}

/**
 * Resolve the packages a set of answers implies, split into deps and devDeps.
 * DEV_DEPENDENCIES decides which bucket a package lands in.
 */
function resolveDependencies(answers) {
  const dependencies = {};
  const devDependencies = {};

  const add = (names, forceDev = false) => {
    for (const name of names) {
      const target = forceDev || DEV_DEPENDENCIES.has(name) ? devDependencies : dependencies;
      target[name] = version(name);
    }
  };

  const css = CSS_PACKAGES[answers.cssFramework];
  if (css) {
    add(css.deps ?? []);
    add(css.dev ?? [], true);
  }

  if (answers.authStrategy && answers.authStrategy !== 'none') {
    add(AUTH_PACKAGES[answers.authStrategy] ?? []);
  }

  // Data fetching is always included for React apps.
  add(['@tanstack/react-query', 'axios']);
  add(['@tanstack/react-query-devtools'], true);

  for (const feature of selectedFeatures(answers)) {
    add(FEATURE_PACKAGES[feature] ?? []);
  }

  // Storybook's Vite builder does not apply to Rsbuild projects.
  if (answers.framework === 'rsbuild-react' && devDependencies['@storybook/react-vite']) {
    delete devDependencies['@storybook/react-vite'];
    add(['storybook-builder-rsbuild'], true);
  }

  return { dependencies, devDependencies };
}

export function generatePackageJson(answers) {
  // create-next-app owns package.json for Next.js projects.
  if (answers.framework === 'nextjs') {
    return null;
  }

  const { dependencies, devDependencies } = resolveDependencies(answers);

  const packageJson = {
    name: answers.projectName,
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts: {
      dev: 'vite',
      build: answers.typescript ? 'tsc && vite build' : 'vite build',
      preview: 'vite preview'
    },
    dependencies: {
      react: version('react'),
      'react-dom': version('react-dom'),
      ...dependencies
    },
    devDependencies: {
      '@types/react': version('@types/react'),
      '@types/react-dom': version('@types/react-dom'),
      '@vitejs/plugin-react': version('@vitejs/plugin-react'),
      vite: version('vite'),
      ...devDependencies
    }
  };

  if (answers.typescript) {
    packageJson.devDependencies.typescript = version('typescript');
  }

  return packageJson;
}

/**
 * Returns ONLY the dependencies beyond what the upstream scaffolder installed.
 *
 * Used in overlay mode, where we merge into the scaffold's existing
 * package.json. create-vite already provides react, react-dom, vite,
 * @vitejs/plugin-react, typescript and the React types — re-pinning them here
 * would overwrite whatever the scaffolder just chose.
 */
export function getOverlayDependencies(answers) {
  return resolveDependencies(answers);
}

export { FEATURES };
