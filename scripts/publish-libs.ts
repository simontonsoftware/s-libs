import { cpSync, rmSync } from 'fs';
import { join } from 'path';
import { getInput, libraries, runCommand, staticLibraries } from './shared.ts';

run();

async function run(): Promise<void> {
  try {
    runCommand('npm whoami');
  } catch {
    runCommand('npm login');
  }

  copyStaticLibs();

  const otp = await getInput('Enter OTP: ');
  const extraArgs = process.argv.slice(2).join(' ');
  for (const project of libraries) {
    const path = join('dist', project);
    runCommand(`npm publish --access public --otp ${otp} ${extraArgs} ${path}`);
  }
}

function copyStaticLibs(): void {
  for (const project of staticLibraries) {
    const targetFolder = join('dist', project);
    rmSync(targetFolder, { force: true, recursive: true });
    cpSync(join('projects', project), targetFolder, { recursive: true });
  }
}
