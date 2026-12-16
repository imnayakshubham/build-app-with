/**
 * Feature definitions and configurations for Vite + React projects
 * Centralized to avoid hardcoding throughout the codebase
 *
 * Version pins live in src/registry/versions.js — the only file in src/ that
 * should contain a literal package version. DEPENDENCY_VERSIONS below is derived
 * from it and kept as a named export for the existing generators.
 */

import { versionsFor } from '#src/registry/versions.js';

// Vite Preset Configurations
export const VITE_PRESETS = {
    STARTER: 'starter',
    STANDARD: 'standard',
    FULL: 'full',
    CUSTOM: 'custom'
};

// Preset Definitions with their included features
export const PRESET_FEATURES = {
    [VITE_PRESETS.STARTER]: {
        routing: [],
        stateMgmt: null,
        forms: [],
        animations: [],
        utilities: []
    },
    [VITE_PRESETS.STANDARD]: {
        routing: ['react-router'],
        stateMgmt: 'zustand',
        forms: ['hook-form'],
        animations: [],
        utilities: ['react-icons', 'react-toastify']
    },
    [VITE_PRESETS.FULL]: {
        routing: ['react-router'],
        stateMgmt: 'zustand',
        forms: ['hook-form'],
        animations: ['motion'],
        utilities: ['react-icons', 'react-toastify', 'react-table', 'react-helmet', 'react-i18next']
    },
    [VITE_PRESETS.CUSTOM]: {
        // User selects everything manually
        routing: [],
        stateMgmt: null,
        forms: [],
        animations: [],
        utilities: []
    }
};

// Feature Categories
export const FEATURE_CATEGORIES = {
    ROUTING: 'routing',
    STATE_MGMT: 'stateMgmt',
    FORMS: 'forms',
    ANIMATIONS: 'animations',
    DRAG_DROP: 'dragDrop',
    UI_LIBS: 'uiLibs',
    UTILITIES: 'utilities'
};

// Available Features
export const FEATURES = {
    // Routing
    REACT_ROUTER: 'react-router',

    // State Management
    REDUX: 'redux',
    ZUSTAND: 'zustand',
    MOBX: 'mobx',

    // Forms
    HOOK_FORM: 'hook-form',
    FORMIK: 'formik',

    // Animations
    MOTION: 'motion',
    REACT_SPRING: 'react-spring',
    REACT_TRANSITION_GROUP: 'react-transition-group',

    // Drag & Drop
    REACT_DND: 'react-dnd',
    DND_KIT: 'dnd-kit',

    // UI Libraries
    ANT_DESIGN: 'ant-design',
    MANTINE: 'mantine',
    SHADCN: 'shadcn',

    // Utilities
    REACT_ICONS: 'react-icons',
    REACT_TOASTIFY: 'react-toastify',
    REACT_TABLE: 'react-table',
    REACT_SELECT: 'react-select',
    REACT_HELMET: 'react-helmet',
    REACT_I18NEXT: 'react-i18next',
    STORYBOOK: 'storybook'
};

// Dependency Versions — derived from the pin registry, never hand-edited here.
export const DEPENDENCY_VERSIONS = versionsFor([
    // Routing (v8 publishes as `react-router`; `react-router-dom` stopped at v7)
    'react-router',

    // State Management
    '@reduxjs/toolkit',
    'react-redux',
    'zustand',
    'mobx',
    'mobx-react-lite',

    // Forms
    'react-hook-form',
    'formik',

    // Animations (`framer-motion` was renamed to `motion`)
    'motion',
    'react-spring',
    'react-transition-group',

    // Drag & Drop
    'react-dnd',
    'react-dnd-html5-backend',
    '@dnd-kit/core',

    // UI Libraries
    'antd',
    '@mantine/core',
    '@mantine/hooks',
    'class-variance-authority',
    'clsx',
    'tailwind-merge',

    // Utilities
    'react-icons',
    'react-toastify',
    '@tanstack/react-table',
    'react-select',
    'react-helmet-async',
    'react-i18next',
    'i18next',
    'storybook',
    '@storybook/react',
    '@storybook/react-vite',
    'storybook-builder-rsbuild'
]);

// Feature to Package Mapping
export const FEATURE_PACKAGES = {
    // Routing
    [FEATURES.REACT_ROUTER]: ['react-router'],

    // State Management
    [FEATURES.REDUX]: ['@reduxjs/toolkit', 'react-redux'],
    [FEATURES.ZUSTAND]: ['zustand'],
    [FEATURES.MOBX]: ['mobx', 'mobx-react-lite'],

    // Forms
    [FEATURES.HOOK_FORM]: ['react-hook-form'],
    [FEATURES.FORMIK]: ['formik'],

    // Animations
    [FEATURES.MOTION]: ['motion'],
    [FEATURES.REACT_SPRING]: ['react-spring'],
    [FEATURES.REACT_TRANSITION_GROUP]: ['react-transition-group'],

    // Drag & Drop
    [FEATURES.REACT_DND]: ['react-dnd', 'react-dnd-html5-backend'],
    [FEATURES.DND_KIT]: ['@dnd-kit/core'],

    // UI Libraries
    [FEATURES.ANT_DESIGN]: ['antd'],
    [FEATURES.MANTINE]: ['@mantine/core', '@mantine/hooks'],
    [FEATURES.SHADCN]: ['class-variance-authority', 'clsx', 'tailwind-merge'],

    // Utilities
    [FEATURES.REACT_ICONS]: ['react-icons'],
    [FEATURES.REACT_TOASTIFY]: ['react-toastify'],
    [FEATURES.REACT_TABLE]: ['@tanstack/react-table'],
    [FEATURES.REACT_SELECT]: ['react-select'],
    [FEATURES.REACT_HELMET]: ['react-helmet-async'],
    [FEATURES.REACT_I18NEXT]: ['react-i18next', 'i18next'],
    // Storybook 8+ requires the `storybook` package alongside the framework package
    [FEATURES.STORYBOOK]: ['storybook', '@storybook/react', '@storybook/react-vite']
};

// Dev Dependencies (packages that should be installed as devDependencies)
export const DEV_DEPENDENCIES = new Set([
    'storybook',
    '@storybook/react',
    '@storybook/react-vite'
]);
