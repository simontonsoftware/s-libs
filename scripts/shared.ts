import { execSync } from 'node:child_process';
import { createInterface } from 'readline';

// in dependency order
export const buildableLibraries = [
  'micro-dash',
  'js-core',
  'rxjs-core',
  'app-state',
  'ng-core',
  'ng-app-state',
  'ng-mat-core',
  'signal-store',
  'ng-dev',
  'ng-jasmine',
  'ng-vitest',
];

export const staticLibraries = ['eslint-config-ng', 'agent-config'];

export const libraries = [...buildableLibraries, ...staticLibraries];

export function runCommand(command: string): void {
  console.log('Running command:', command);
  execSync(command, { stdio: 'inherit' });
}

export async function getInput(text: string): Promise<string> {
  return new Promise<string>((resolve) => {
    const reader = createInterface(process.stdin, process.stdout);
    reader.question(text, (answer) => {
      resolve(answer);
      reader.close();
    });
  });
}
