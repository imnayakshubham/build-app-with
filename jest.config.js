/** @type {import('jest').Config} */
export default {
    testEnvironment: 'node',

    moduleFileExtensions: ['js', 'json', 'ts'],

    transform: {
        '^.+\\.(js|ts)$': 'babel-jest'
    },

    testMatch: [
        '**/__tests__/**/*.(js|ts)',
        '**/*.(test|spec).(js|ts)'
    ],

    collectCoverage: true,
    coverageDirectory: 'coverage',
    coverageReporters: ['text', 'lcov', 'html'],

    collectCoverageFrom: [
        'src/**/*.{js,ts}',
        '!src/**/*.d.ts',
        '!src/**/*.test.{js,ts}',
        '!src/**/*.spec.{js,ts}',
        '!src/**/__tests__/**',
        '!src/**/node_modules/**'
    ],

    coverageThreshold: {
        global: {
            branches: 1.5,
            functions: 5,
            lines: 2.5,
            statements: 2.5
        }
    },

    setupFilesAfterEnv: ['<rootDir>/src/__tests__/setup.js'],

    moduleNameMapper: {
        '^#src/(.*)$': '<rootDir>/src/$1'
    },

    clearMocks: true,

    restoreMocks: true,

    verbose: true,

    testTimeout: 10000,

    testPathIgnorePatterns: [
        '/node_modules/',
        '/dist/',
        '/build/',
        '/src/__tests__/setup.js'
    ],

    transformIgnorePatterns: [
        'node_modules/(?!(chalk|ora|inquirer|execa|fs-extra)/)'
    ]
};
