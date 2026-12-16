export const VITE_PRESETS = {
    STARTER: 'starter',
    STANDARD: 'standard',
    FULL: 'full',
    CUSTOM: 'custom'
};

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
        routing: [],
        stateMgmt: null,
        forms: [],
        animations: [],
        utilities: []
    }
};

export const FEATURE_PACKAGES = {
    'react-router': ['react-router'],
    'redux': ['@reduxjs/toolkit', 'react-redux'],
    'zustand': ['zustand'],
    'mobx': ['mobx', 'mobx-react-lite'],
    'hook-form': ['react-hook-form'],
    'formik': ['formik'],
    'motion': ['motion'],
    'react-spring': ['react-spring'],
    'react-transition-group': ['react-transition-group'],
    'react-dnd': ['react-dnd', 'react-dnd-html5-backend'],
    'dnd-kit': ['@dnd-kit/core'],
    'ant-design': ['antd'],
    'react-icons': ['react-icons'],
    'react-toastify': ['react-toastify'],
    'react-table': ['@tanstack/react-table'],
    'react-select': ['react-select'],
    'react-helmet': ['react-helmet-async'],
    'react-i18next': ['react-i18next', 'i18next'],
    'storybook': ['storybook', '@storybook/react', '@storybook/react-vite']
};

export const DEV_DEPENDENCIES = new Set([
    'storybook',
    '@storybook/react',
    '@storybook/react-vite',
    'storybook-builder-rsbuild',
    '@tanstack/react-query-devtools'
]);
