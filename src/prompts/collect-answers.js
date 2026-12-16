import inquirer from 'inquirer';
import { validateProjectName } from '#src/utils/path-security.js';
import { getPrompts } from './index.js';

const CREATE = 'create';
const CANCEL = 'cancel';

const resolveChoices = (question, answers) =>
    typeof question.choices === 'function' ? question.choices(answers) : question.choices;

const isAsked = (question, answers) => !question.when || question.when(answers);

function isStillValid(question, answers) {
    const value = answers[question.name];
    if (question.type === 'input') return question.validate(value, answers) === true;
    const allowed = resolveChoices(question, answers).map((choice) => choice.value);
    return [value].flat().every((item) => allowed.includes(item));
}

export function pruneAnswers(questions, answers) {
    const kept = {};
    for (const question of questions) {
        if (answers[question.name] === undefined || !isAsked(question, kept)) continue;
        const candidate = { ...kept, [question.name]: answers[question.name] };
        if (isStillValid(question, candidate)) kept[question.name] = answers[question.name];
    }
    return kept;
}

const isComplete = (questions, answers) =>
    questions.every((question) => !isAsked(question, answers) || answers[question.name] !== undefined);

async function askMissing(questions, answers) {
    let current = pruneAnswers(questions, answers);
    while (!isComplete(questions, current)) {
        // inquirer skips every question that already has an answer.
        current = pruneAnswers(questions, await inquirer.prompt(questions, current));
    }
    return current;
}

export function describeAnswer(question, answers) {
    const value = answers[question.name];
    if (question.type === 'input') return value;
    const names = resolveChoices(question, answers)
        .filter((choice) => [value].flat().includes(choice.value))
        .map((choice) => choice.name);
    return names.join(', ') || 'None';
}

async function review(questions, answers) {
    const { action } = await inquirer.prompt([{
        type: 'list',
        name: 'action',
        message: 'Review your choices. Select one to change it, or create the project:',
        pageSize: 20,
        choices: [
            { name: '✅ Create project', value: CREATE },
            new inquirer.Separator(),
            ...questions.filter((question) => isAsked(question, answers)).map((question) => ({
                name: `${question.label}: ${describeAnswer(question, answers)}`,
                value: question.name
            })),
            new inquirer.Separator(),
            { name: '❌ Cancel', value: CANCEL }
        ]
    }]);
    return action;
}

export async function collectAnswers(cliProjectName = null) {
    if (cliProjectName) validateProjectName(cliProjectName);

    const questions = getPrompts();
    let answers = await askMissing(questions, cliProjectName ? { projectName: cliProjectName } : {});

    for (;;) {
        const action = await review(questions, answers);
        if (action === CREATE) return answers;
        if (action === CANCEL) return null;

        const { [action]: previous, ...rest } = answers;
        const changed = await inquirer.prompt([{
            ...questions.find((question) => question.name === action),
            when: true,
            default: previous
        }], rest);
        answers = await askMissing(questions, changed);
    }
}
