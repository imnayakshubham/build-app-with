import ora from 'ora';
import { logger, withSpinner } from '#src/core/logger.js';

const MESSAGES = { start: 'Working', success: 'Done', failure: 'Failed' };

function mockSpinner() {
    const spinner = { start: jest.fn(() => spinner), succeed: jest.fn(), fail: jest.fn() };
    ora.mockReturnValue(spinner);
    return spinner;
}

describe('logger', () => {
    it('redacts secrets', () => {
        const error = jest.spyOn(console, 'error').mockImplementation(() => {});
        logger.error('token=abc123');
        expect(error.mock.calls[0].join(' ')).not.toContain('abc123');
    });
});

describe('withSpinner', () => {
    const { columns } = process.stderr;
    afterEach(() => { process.stderr.columns = columns; });

    it('reports success and returns the result', async () => {
        const spinner = mockSpinner();
        await expect(withSpinner(MESSAGES, async () => 42)).resolves.toBe(42);
        expect(spinner.succeed).toHaveBeenCalledWith('Done');
    });

    it('reports failure and rethrows', async () => {
        const spinner = mockSpinner();
        await expect(withSpinner(MESSAGES, async () => { throw new Error('boom'); })).rejects.toThrow('boom');
        expect(spinner.fail).toHaveBeenCalledWith('Failed');
    });

    it('does not animate in a terminal that reports a width of 0', async () => {
        mockSpinner();
        process.stderr.columns = 0;
        await withSpinner(MESSAGES, async () => {});
        expect(ora).toHaveBeenLastCalledWith(expect.objectContaining({ isEnabled: false }));
    });
});
