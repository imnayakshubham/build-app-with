import { createRequire } from 'module';

const { version } = createRequire(import.meta.url)('../package.json');

const [major, minor] = process.versions.node.split('.').map(Number);
const isNodeSupported = (major === 20 && minor >= 19) || (major === 22 && minor >= 12) || major > 22;

const HELP = `
🚀 Build App With - Interactive Project Creator

USAGE:
  npx build-app-with [project-name] [options]

ARGUMENTS:
  project-name    Name of the project to create (optional)

OPTIONS:
  -h, --help     Show this help message
  -v, --version  Show version number

EXAMPLES:
  npx build-app-with                    # Interactive mode
  npx build-app-with my-awesome-app     # Create project with name

Review and change your answers before anything is created.

For more information, visit: https://github.com/imnayakshubham/build-app-with
`;

function fail(message) {
  console.error(`✗ ${message}`);
  process.exitCode = 1;
}

export async function runCli(createApp) {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(HELP);
    return;
  }
  if (args.includes('--version') || args.includes('-v')) {
    console.log(`v${version}`);
    return;
  }

  if (!isNodeSupported) {
    fail(`Node.js 20.19+ or 22.12+ is required. You have ${process.versions.node}.`);
    return;
  }
  if (!process.stdin.isTTY) {
    fail('build-app-with asks questions, so it needs an interactive terminal.');
    return;
  }

  console.log(`🚀 Build App With v${version}\n`);
  await createApp(args.find((arg) => !arg.startsWith('-')));
}
