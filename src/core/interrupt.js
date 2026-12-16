const INTERRUPTED_EXIT_CODE = 130;

const controller = new AbortController();
let exitImmediately = true;

export const interruptSignal = controller.signal;

function onInterrupt() {
    if (exitImmediately) {
        console.log('\nCancelled.');
        process.exit(INTERRUPTED_EXIT_CODE);
    }
    exitImmediately = true; // a second Ctrl+C skips the cleanup
    controller.abort(new Error('Interrupted'));
}

export function handleInterrupts() {
    process.on('SIGINT', onInterrupt);
    process.on('SIGTERM', onInterrupt);
}

// Ctrl+C or Ctrl+D at a question closes the prompt without settling its promise.
export async function exitIfAbandoned(askQuestions) {
    const existingListeners = process.listeners('exit');

    const onAbandoned = () => {
        // inquirer's own exit listener throws when its prompt is already closed.
        process.listeners('exit')
            .filter((listener) => !existingListeners.includes(listener))
            .forEach((listener) => process.off('exit', listener));
        onInterrupt();
    };

    process.once('beforeExit', onAbandoned);
    const answers = await askQuestions();
    process.off('beforeExit', onAbandoned);
    return answers;
}

export function cleanUpOnInterrupt() {
    exitImmediately = false;
}
