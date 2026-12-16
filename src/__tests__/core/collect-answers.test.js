import inquirer from 'inquirer';
import { getPrompts, checkProjectName, finalizeAnswers } from '#src/prompts/index.js';
import { collectAnswers, describeAnswer, pruneAnswers } from '#src/prompts/collect-answers.js';
import { getOverlayDependencies } from '#src/generators/overlay-dependencies.js';

const FRAMEWORKS = ['nextjs', 'vite-react', 'rsbuild-react', 'express', 'fastify'];
const prompt = (name) => getPrompts().find((question) => question.name === name);

const CUSTOM_VITE = {
    framework: 'vite-react',
    vitePreset: 'custom',
    projectName: 'my-app',
    typescript: true,
    cssFramework: 'tailwind',
    authStrategy: 'clerk',
    routing: ['react-router'],
    stateMgmt: 'zustand',
    forms: [],
    animations: [],
    dragDrop: [],
    uiLibs: [],
    utilities: []
};

// Mimics inquirer: skip answered or hidden questions, answer the rest from `replies`.
function scriptPrompts(actions, replies) {
    inquirer.prompt.mockImplementation(async (questions, initial = {}) => {
        if (questions[0].name === 'action') return { action: actions.shift() };
        const answers = { ...initial };
        for (const question of questions) {
            const asked = typeof question.when === 'function' ? question.when(answers) : true;
            if (answers[question.name] !== undefined || !asked) continue;
            answers[question.name] = replies[question.name].shift();
        }
        return answers;
    });
}

describe('prompts', () => {
    it('asks about TypeScript for every framework, preselecting Yes', () => {
        expect(prompt('typescript').when).toBeUndefined();
        expect(prompt('typescript').default).toBe(true);
        expect(prompt('typescript').choices.map((choice) => choice.value)).toEqual([true, false]);
    });

    it.each(FRAMEWORKS)('keeps the TypeScript choice for %s', (framework) => {
        expect(finalizeAnswers({ framework }).typescript).toBe(true);
        expect(finalizeAnswers({ framework, typescript: false }).typescript).toBe(false);
    });

    it('offers Better Auth only for Next.js', () => {
        const values = (framework) => prompt('authStrategy').choices({ framework }).map((choice) => choice.value);
        expect(values('nextjs')).toContain('better-auth');
        expect(values('vite-react')).not.toContain('better-auth');
    });

    it('rejects names the official CLIs would reject', () => {
        expect(checkProjectName('my-app', { framework: 'nextjs' })).toBe(true);
        expect(checkProjectName('MyApp', { framework: 'nextjs' })).not.toBe(true);
        expect(checkProjectName('MyApp', { framework: 'vite-react' })).toBe(true);
        expect(checkProjectName('../evil', { framework: 'vite-react' })).not.toBe(true);
    });

    it.each(['nextjs', 'vite-react', 'rsbuild-react'])('installs something for every CSS option in %s', (framework) => {
        const choices = prompt('cssFramework').choices
            .map((choice) => choice.value)
            .filter((value) => !['tailwind', 'vanilla'].includes(value));
        for (const cssFramework of choices) {
            const { dependencies } = getOverlayDependencies({ framework, cssFramework, vitePreset: 'starter' });
            expect(Object.keys(dependencies).length).toBeGreaterThan(0);
        }
    });

    it('installs something for every package option', () => {
        for (const name of ['routing', 'stateMgmt', 'forms', 'animations', 'dragDrop', 'uiLibs', 'utilities']) {
            for (const { value } of prompt(name).choices.filter((choice) => choice.value)) {
                const { dependencies, devDependencies } = getOverlayDependencies({
                    framework: 'vite-react', vitePreset: 'starter', [name]: value
                });
                expect(Object.keys({ ...dependencies, ...devDependencies }).length).toBeGreaterThan(0);
            }
        }
    });
});

describe('collectAnswers', () => {
    it('drops answers that no longer apply when the framework changes', () => {
        expect(pruneAnswers(getPrompts(), { ...CUSTOM_VITE, framework: 'express' })).toEqual({
            framework: 'express', projectName: 'my-app', typescript: true
        });
    });

    it('drops a choice the new framework does not offer', () => {
        const pruned = pruneAnswers(getPrompts(), { ...CUSTOM_VITE, authStrategy: 'better-auth' });
        expect(pruned).not.toHaveProperty('authStrategy');
        expect(pruned.cssFramework).toBe('tailwind');
    });

    it('returns the answers once confirmed and does not ask for a name given on the command line', async () => {
        scriptPrompts(['create'], { framework: ['fastify'], typescript: [true] });
        await expect(collectAnswers('from-cli')).resolves.toEqual({
            framework: 'fastify', projectName: 'from-cli', typescript: true
        });
    });

    it('lets the user change an answer and asks only the questions that become relevant', async () => {
        scriptPrompts(['framework', 'typescript', 'create'], {
            framework: ['express', 'vite-react'],
            vitePreset: ['starter'],
            typescript: [true, false]
        });
        await expect(collectAnswers('my-app')).resolves.toEqual({
            framework: 'vite-react', vitePreset: 'starter', projectName: 'my-app', typescript: false
        });
    });

    it('returns null when cancelled', async () => {
        scriptPrompts(['cancel'], { framework: ['express'], typescript: [true] });
        await expect(collectAnswers('my-app')).resolves.toBeNull();
    });

    it('rejects an unsafe command line name before asking anything', async () => {
        inquirer.prompt.mockReset();
        await expect(collectAnswers('../evil')).rejects.toThrow();
        expect(inquirer.prompt).not.toHaveBeenCalled();
    });

    it('describes answers by their label', () => {
        expect(describeAnswer(prompt('typescript'), { typescript: false })).toBe('No');
        expect(describeAnswer(prompt('forms'), { forms: [] })).toBe('None');
    });
});
