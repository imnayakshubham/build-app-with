export const PINS = {
    'typescript': '^6.0.3',
    '@types/node': '^26.1.2',
    'tailwindcss': '^4.3.3',
    '@tailwindcss/vite': '^4.3.3',
    'bootstrap': '^5.3.8',
    '@mui/material': '^9.2.0',
    '@emotion/react': '^11.14.0',
    '@emotion/styled': '^11.14.1',
    '@chakra-ui/react': '^3.36.1',
    '@mantine/core': '^9.5.0',
    '@mantine/hooks': '^9.5.0',
    'antd': '^6.5.3',
    'styled-components': '^6.4.4',
    'react-router': '^8.3.0',
    'zustand': '^5.0.14',
    '@reduxjs/toolkit': '^2.12.0',
    'react-redux': '^9.3.0',
    'mobx': '^7.0.0',
    'mobx-react-lite': '^5.0.0',
    'react-hook-form': '^7.84.0',
    'formik': '^2.4.9',
    '@tanstack/react-query': '^5.101.4',
    '@tanstack/react-query-devtools': '^5.101.4',
    'axios': '^1.19.0',
    'motion': '^12.43.0',
    'react-spring': '^10.0.4',
    'react-transition-group': '^4.4.5',
    '@dnd-kit/core': '^6.3.1',
    'react-dnd': '^16.0.1',
    'react-dnd-html5-backend': '^16.0.1',
    'react-icons': '^5.7.0',
    'react-toastify': '^11.1.0',
    '@tanstack/react-table': '^8.21.3',
    'react-select': '^5.10.2',
    'react-helmet-async': '^3.0.0',
    'react-i18next': '^17.0.11',
    'i18next': '^26.3.6',
    'storybook': '^10.5.5',
    '@storybook/react': '^10.5.5',
    '@storybook/react-vite': '^10.5.5',
    'storybook-builder-rsbuild': '^3.3.4',
    '@clerk/react': '^6.12.10',
    '@auth0/auth0-react': '^2.22.1',
    'firebase': '^12.17.0',
    'better-auth': '^1.7.30',
    '@clerk/nextjs': '^7.15.1',
    '@auth0/nextjs-auth0': '^4.35.0',
    'express': '^5.2.1',
    '@types/express': '^5.0.6',
    '@types/morgan': '^1.9.10',
    '@types/cookie-parser': '^1.4.10',
    'tsx': '^4.23.16',
    'fastify': '^5.11.0',
    'morgan': '^1.11.0',
    'cookie-parser': '^1.4.7'
};

export const HOLDS = {
    typescript: 'The official Vite and Rsbuild templates still use TypeScript 6.'
};

// Pinned exactly: a new major can silently break the arguments we pass.
export const SCAFFOLDERS = {
    'create-vite': 'create-vite@9.1.2',
    'create-next-app': 'create-next-app@16.2.12',
    'create-rsbuild': 'create-rsbuild@2.1.9',
    'fastify-cli': 'fastify-cli@8.0.0',
    'express-generator': 'express-generator@4.16.1'
};

export function version(name) {
    if (!PINS[name]) {
        throw new Error(`No version pinned for "${name}". Add it to src/registry/versions.js.`);
    }
    return PINS[name];
}

export function versionsFor(names) {
    return Object.fromEntries(names.map((name) => [name, version(name)]));
}
