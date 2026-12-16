global.console = {
    ...console,
    log: jest.fn(),
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn()
};

jest.mock('fs-extra', () => ({
    ensureFile: jest.fn(),
    pathExists: jest.fn(),
    readFile: jest.fn(),
    readJSON: jest.fn(),
    remove: jest.fn(),
    writeFile: jest.fn(),
    writeJSON: jest.fn()
}));

jest.mock('execa', () => ({
    execa: jest.fn()
}));

jest.mock('inquirer', () => ({
    prompt: jest.fn(),
    Separator: class Separator {}
}));

jest.mock('ora', () => jest.fn());

jest.mock('chalk', () => ({
    red: jest.fn((text) => text),
    green: jest.fn((text) => text),
    yellow: jest.fn((text) => text),
    blue: jest.fn((text) => text),
    cyan: jest.fn((text) => text),
    dim: jest.fn((text) => text)
}));
