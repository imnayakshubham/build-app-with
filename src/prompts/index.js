import { VITE_PRESETS } from '#src/constants/vite-features.js';
import { applyPresetFeatures, presetToSetupType } from '#src/utils/answer-helpers.js';
import { validateProjectName } from '#src/utils/path-security.js';

const isReactFrontend = (fw) => fw === 'vite-react' || fw === 'rsbuild-react';
const isCustomReact = (answers) => isReactFrontend(answers.framework) && answers.vitePreset === VITE_PRESETS.CUSTOM;
const isCustomNext = (answers) => answers.framework === 'nextjs' && answers.setupType === 'customize';

const FEATURE_PROMPTS = [
    {
        type: 'checkbox',
        name: 'routing',
        label: 'Routing',
        message: 'Select Routing packages (install only):',
        choices: [
            { name: 'React Router (Navigation)', value: 'react-router' }
        ]
    },
    {
        type: 'list',
        name: 'stateMgmt',
        label: 'State management',
        message: 'Select State Management packages (install only):',
        choices: [
            { name: 'None', value: '' },
            { name: 'Redux Toolkit (State Management)', value: 'redux' },
            { name: 'Zustand (State Management)', value: 'zustand' },
            { name: 'MobX (State Management)', value: 'mobx' }
        ],
        default: 0
    },
    {
        type: 'checkbox',
        name: 'forms',
        label: 'Forms',
        message: 'Select Forms packages (install only):',
        choices: [
            { name: 'React Hook Form', value: 'hook-form' },
            { name: 'Formik (Form Handling)', value: 'formik' }
        ]
    },
    {
        type: 'checkbox',
        name: 'animations',
        label: 'Animations',
        message: 'Select Animations packages (install only):',
        choices: [
            { name: 'Motion (Animations)', value: 'motion' },
            { name: 'React Spring (Animations)', value: 'react-spring' },
            { name: 'React Transition Group', value: 'react-transition-group' }
        ]
    },
    {
        type: 'checkbox',
        name: 'dragDrop',
        label: 'Drag & drop',
        message: 'Select Drag & Drop packages (install only):',
        choices: [
            { name: 'React DnD (Drag & Drop)', value: 'react-dnd' },
            { name: 'dnd kit (Drag & Drop)', value: 'dnd-kit' }
        ]
    },
    {
        type: 'checkbox',
        name: 'uiLibs',
        label: 'UI libraries',
        message: 'Select UI Library packages (install only):',
        choices: [
            { name: 'Ant Design', value: 'ant-design' },
            { name: 'Bootstrap', value: 'bootstrap' },
            { name: 'Material-UI (MUI)', value: 'mui' },
            { name: 'Chakra UI', value: 'chakra' },
            { name: 'Mantine', value: 'mantine' }
        ]
    },
    {
        type: 'checkbox',
        name: 'utilities',
        label: 'Utilities',
        message: 'Select Utilities packages (install only):',
        choices: [
            { name: 'React Icons', value: 'react-icons' },
            { name: 'React Toastify (Notifications)', value: 'react-toastify' },
            { name: 'React Table', value: 'react-table' },
            { name: 'React Select', value: 'react-select' },
            { name: 'React Helmet (Document Head mgmt)', value: 'react-helmet' },
            { name: 'React i18next (Internationalization)', value: 'react-i18next' },
            { name: 'Storybook (UI Dev Environment)', value: 'storybook' }
        ]
    }
];

export function checkProjectName(input, answers = {}) {
    try {
        validateProjectName(input);
    } catch (error) {
        return error.message;
    }
    if (answers.framework === 'nextjs' && /[A-Z]/.test(input)) {
        return 'Next.js project names cannot contain capital letters';
    }
    return true;
}

export function getPrompts() {
    return [
        {
            type: 'list',
            name: 'framework',
            label: 'Framework',
            message: 'Choose your app framework:',
            choices: [
                { name: 'Next.js (React Full-stack)', value: 'nextjs' },
                { name: 'Vite + React (Frontend)', value: 'vite-react' },
                { name: 'Rsbuild + React (Frontend)', value: 'rsbuild-react' },
                { name: 'Express.js (Node.js Backend)', value: 'express' },
                { name: 'Fastify (Node.js Backend)', value: 'fastify' }
            ]
        },
        {
            type: 'list',
            name: 'vitePreset',
            label: 'Setup',
            message: 'Choose your project setup:',
            choices: [
                { name: '🚀 Starter - Minimal setup (React + CSS)', value: 'starter' },
                { name: '📦 Standard - Recommended (adds routing, state, forms, data fetching and icon packages) ⭐', value: 'standard' },
                { name: '🎨 Full - Standard plus animation, table, head and i18n packages', value: 'full' },
                { name: '⚙️  Custom - Advanced (choose packages manually)', value: 'custom' }
            ],
            default: VITE_PRESETS.STANDARD,
            when: (answers) => isReactFrontend(answers.framework)
        },
        {
            type: 'list',
            name: 'setupType',
            label: 'Setup',
            message: 'Choose a setup type:',
            choices: [
                { name: 'Default (Quick start with recommended settings)', value: 'default' },
                { name: 'Customize (Advanced: choose your own settings)', value: 'customize' }
            ],
            when: (answers) => answers.framework === 'nextjs'
        },
        {
            type: 'input',
            name: 'projectName',
            label: 'Project name',
            message: 'What is your project name?',
            validate: checkProjectName,
            default: 'my-app'
        },
        {
            type: 'list',
            name: 'typescript',
            label: 'TypeScript',
            message: 'Use TypeScript?',
            choices: [
                { name: 'Yes', value: true },
                { name: 'No', value: false }
            ],
            default: true
        },
        {
            type: 'list',
            name: 'cssFramework',
            label: 'CSS',
            message: 'Choose a CSS framework:',
            choices: [
                { name: 'Tailwind CSS', value: 'tailwind' },
                { name: 'Bootstrap (install only)', value: 'bootstrap' },
                { name: 'Material-UI (MUI) (install only)', value: 'mui' },
                { name: 'Chakra UI (install only)', value: 'chakra' },
                { name: 'Mantine (install only)', value: 'mantine' },
                { name: 'Styled Components (install only)', value: 'styled-components' },
                { name: 'Vanilla CSS', value: 'vanilla' }
            ],
            when: (answers) => isCustomNext(answers) ||
                (isReactFrontend(answers.framework) && answers.vitePreset !== VITE_PRESETS.STARTER)
        },
        {
            type: 'list',
            name: 'authStrategy',
            label: 'Authentication',
            message: 'Choose an authentication package (install only):',
            choices: (answers) => [
                { name: 'Clerk', value: 'clerk' },
                ...(answers.framework === 'nextjs' ? [{ name: 'Better Auth', value: 'better-auth' }] : []),
                { name: 'Auth0', value: 'auth0' },
                { name: 'Firebase Auth', value: 'firebase-auth' },
                { name: 'None', value: 'none' }
            ],
            default: 'none',
            when: (answers) => isCustomNext(answers) || isCustomReact(answers)
        },
        ...FEATURE_PROMPTS.map((prompt) => ({ ...prompt, when: isCustomReact }))
    ];
}

export function finalizeAnswers(answers) {
    const finalized = { ...answers, typescript: answers.typescript ?? true };

    if (isReactFrontend(finalized.framework)) {
        finalized.vitePreset ??= VITE_PRESETS.STANDARD;
        finalized.setupType = presetToSetupType(finalized.vitePreset);
        finalized.cssFramework ??= 'vanilla';
        return applyPresetFeatures(finalized, finalized.vitePreset);
    }

    if (finalized.framework === 'nextjs') {
        finalized.cssFramework ??= 'tailwind';
    }

    return finalized;
}
