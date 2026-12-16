import chalk from 'chalk';

export function successMessage(projectName, { isInstalled }) {
  const steps = [
    `cd ${projectName}`,
    ...(isInstalled ? [] : ['npm install']),
    'npm run dev'
  ];

  console.log(chalk.green.bold(`\n🎉 Project "${projectName}" is ready!\n`));
  console.log('Next steps:');
  steps.forEach((step) => console.log(chalk.cyan(`  ${step}`)));
}
