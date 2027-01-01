import { buildableLibraries, runCommand } from './shared.ts';

const vitestProjects = new Set([
  'js-core',
  'ng-core',
  'ng-vitest',
  'signal-store',
]);

const testableProjects = [...buildableLibraries, 'integration'];
for (const project of testableProjects) {
  if (vitestProjects.has(project)) {
    runCommand(`npm run test -- ${project}`);
  } else {
    runCommand(
      `npm run test -- ${project} --no-watch --no-progress --browsers=ChromeHeadless`,
    );
  }
}
