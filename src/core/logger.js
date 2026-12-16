import chalk from 'chalk';
import ora from 'ora';
import { sanitizeSensitiveData } from '#src/utils/security.js';

const isDevelopment = process.env.NODE_ENV === 'development';
const isQuiet = process.env.QUIET === 'true';

export const logger = {
    debug(message) {
        if (isDevelopment) console.log(chalk.dim(sanitizeSensitiveData(message)));
    },

    info(message) {
        if (!isQuiet) console.log(chalk.blue('ℹ'), sanitizeSensitiveData(message));
    },

    warning(message) {
        if (!isQuiet) console.log(chalk.yellow('⚠'), sanitizeSensitiveData(message));
    },

    error(message) {
        console.error(chalk.red('✗'), sanitizeSensitiveData(message));
    }
};

export async function withSpinner({ start, success, failure }, task) {
    const spinner = ora({
        text: start,
        discardStdin: false,
        isSilent: isQuiet,
        // ora loops forever in terminals that report a width of 0.
        ...(process.stderr.columns === 0 && { isEnabled: false })
    }).start();

    try {
        const result = await task();
        spinner.succeed(success);
        return result;
    } catch (error) {
        spinner.fail(failure);
        throw error;
    }
}
