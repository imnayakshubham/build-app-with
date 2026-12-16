import fs from 'fs-extra';
import ora from 'ora';
import { execa } from 'execa';
import { generateApp } from '#src/create-app.js';

const ANSWERS = { framework: 'fastify', projectName: 'my-app' };

describe('generateApp', () => {
    beforeEach(() => {
        const spinner = { start: () => spinner, succeed: jest.fn(), fail: jest.fn() };
        ora.mockReturnValue(spinner);
        fs.remove.mockReset();
    });

    it('removes the unfinished project when the official CLI fails', async () => {
        fs.pathExists.mockResolvedValue(false);
        execa.mockRejectedValue(new Error('network down'));
        await expect(generateApp(ANSWERS)).rejects.toThrow('network down');
        expect(fs.remove).toHaveBeenCalledWith(expect.stringMatching(/my-app$/));
    });

    it('fails when the official CLI creates nothing', async () => {
        fs.pathExists.mockResolvedValue(false);
        execa.mockResolvedValue({});
        await expect(generateApp(ANSWERS)).rejects.toThrow('without creating a project');
        expect(fs.remove).toHaveBeenCalled();
    });

    it('never removes an existing folder with the same name', async () => {
        fs.pathExists.mockResolvedValueOnce(true).mockResolvedValue(false);
        execa.mockRejectedValue(new Error('network down'));
        await expect(generateApp(ANSWERS)).rejects.toThrow();
        expect(fs.remove).toHaveBeenCalledTimes(1);
        expect(fs.remove).toHaveBeenCalledWith(expect.stringMatching(/my-app-1$/));
    });
});
