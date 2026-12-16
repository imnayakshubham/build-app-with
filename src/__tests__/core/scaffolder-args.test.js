import { viteArgs, rsbuildArgs, nextArgs, fastifyArgs, expressArgs } from '#src/utils/scaffolder-args.js';
import { isCommandAllowed } from '#src/utils/secure-exec.js';
import { SCAFFOLDERS } from '#src/registry/versions.js';

const TS = { typescript: true, tailwind: true };
const JS = { typescript: false, tailwind: false };

const BUILDERS = [
    ['vite', viteArgs],
    ['rsbuild', rsbuildArgs],
    ['next', nextArgs],
    ['fastify', fastifyArgs],
    ['express', expressArgs]
];

describe.each(BUILDERS)('%s arguments', (_name, build) => {
    it.each([['TypeScript', TS], ['JavaScript', JS]])('are allowed for %s', (_language, options) => {
        expect(isCommandAllowed('npx', build('my-app', options))).toBe(true);
    });

    it('use an exactly pinned CLI without an install prompt', () => {
        const [yes, spec] = build('my-app', TS);
        expect(yes).toBe('-y');
        expect(spec).toMatch(/@\d+\.\d+\.\d+$/);
    });

    it('reject an unsafe project name', () => {
        expect(() => build('app; rm -rf /', TS)).toThrow();
        expect(() => build('--overwrite', TS)).toThrow();
    });
});

describe('language selection', () => {
    it.each([
        [viteArgs, 'react-ts', 'react'],
        [rsbuildArgs, 'react-ts', 'react-js'],
        [nextArgs, '--typescript', '--js'],
        [fastifyArgs, '--lang=ts', '--esm']
    ])('picks the matching official template', (build, typescript, javascript) => {
        expect(build('my-app', TS)).toContain(typescript);
        expect(build('my-app', JS)).toContain(javascript);
    });
});

describe('isCommandAllowed', () => {
    it.each([
        ['an unknown scaffolder', ['-y', 'evil-pkg@1.0.0', 'app']],
        ['an unpinned scaffolder', ['-y', 'create-vite@latest', 'app']],
        ['an unknown template', ['-y', SCAFFOLDERS['create-vite'], 'app', '--template', 'react-swc-ts']],
        ['a missing option value', ['-y', SCAFFOLDERS['create-vite'], 'app', '--template']],
        ['an unknown flag', ['-y', SCAFFOLDERS['create-vite'], 'app', '--exec', 'x']],
        ['shell metacharacters', ['-y', SCAFFOLDERS['create-vite'], 'app;rm -rf /']],
        ['an unsafe import alias', ['-y', SCAFFOLDERS['create-next-app'], 'app', '--import-alias', '../../etc']],
        ['fastify without generate', ['-y', SCAFFOLDERS['fastify-cli'], 'app', '--lang=ts']],
        ['an unknown rsbuild tool', ['-y', SCAFFOLDERS['create-rsbuild'], '-d', 'app', '--tools', 'curl']]
    ])('rejects %s', (_label, args) => {
        expect(isCommandAllowed('npx', args)).toBe(false);
    });
});
