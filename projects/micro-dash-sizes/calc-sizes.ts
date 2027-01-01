/**
 * Calculates bundle sizes for micro-dash functions and updates their doc comments.
 *
 * Usage: `npm run calc-micro-dash-sizes [-- <base> [-l <m|l|ml>]]`
 * - `<base>`: filename base (e.g. `map-values`), or `all` for all
 * - `-l, --lib`: `m` for micro-dash, `l` for lodash, `ml` for both (default: `ml`)
 * - Run with no arguments for interactive mode.
 */
import { execSync } from 'child_process';
import * as fs from 'fs';
import { writeFileSync } from 'fs';
import { glob } from 'glob';
import { parseArgs } from 'node:util';
import * as path from 'path';
import * as readline from 'readline';
import { explore } from 'source-map-explorer';
import type { ExploreResult } from 'source-map-explorer/lib/types';

const rootDir = path.join(import.meta.dirname, '..', '..');
const mainDir = path.join(import.meta.dirname, 'src');
const appDir = path.join(mainDir, 'app');
const bundleDir = path.join(rootDir, 'dist', 'micro-dash-sizes', 'browser');
const sourceDir = path.join(rootDir, 'projects', 'micro-dash', 'src', 'lib');

// eslint-disable-next-line @typescript-eslint/no-floating-promises -- `await` would be appropriate here, but it's not allowed with `commonjs` modules, which are needed for the imports
run();

async function run(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      lib: { type: 'string', short: 'l' },
    },
  });

  if (positionals.length > 0 || values.lib !== undefined) {
    await runOnce(positionals[0] ?? 'all', values.lib ?? 'ml');
    return;
  }

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  while (true) {
    const base = await getInput(
      'Filename base (e.g. "map-values"), or "all" for all: ',
    );
    const library = await getInput(
      'Which libraries ("m" for microdash, "l" for lodash, "ml" for both): ',
    );
    await runOnce(base, library);
  }
}

async function runOnce(rawBase: string, rawLibrary: string): Promise<void> {
  const base = rawBase === 'all' ? '*' : rawBase;
  const library = parseLibrary(rawLibrary);
  if (library !== 'lodash') {
    console.log('rebuilding micro-dash ...');
    execSync('ng build micro-dash', { cwd: rootDir });
  }
  await buildAndExplore(`**/${base}.${library}.ts`);
}

function parseLibrary(library: string): string {
  if (library.includes('m') && library.includes('l')) {
    return '*';
  } else if (library.includes('l')) {
    return 'lodash';
  } else {
    return 'microdash';
  }
}

async function getInput(text: string): Promise<string> {
  return new Promise<string>((resolve) => {
    const reader = readline.createInterface(process.stdin, process.stdout);
    reader.question(text, (answer) => {
      resolve(answer);
      reader.close();
    });
  });
}

async function buildAndExplore(fileGlob: string): Promise<void> {
  const inputPaths = await getPaths(fileGlob);
  for (const inputPath of inputPaths) {
    build(inputPath);
    const summary = await inspect();
    if (summary !== undefined) {
      updateComment(inputPath, summary);
    }
  }
}

async function getPaths(fileGlob: string): Promise<string[]> {
  return glob(fileGlob, {
    cwd: appDir,
    matchBase: true,
    absolute: true,
    ignore: '**/*.spec.ts',
  });
}

function build(inputPath: string): void {
  const importFile = path.relative(mainDir, inputPath);
  const importPath = `./${importFile.replace(/\\/gu, '/').replace('.ts', '')}`;

  // lodash files come first, so print only on those
  const lodashIndex = importPath.indexOf('.lodash');
  if (lodashIndex > 0) {
    console.log(importPath.substring(0, lodashIndex));
  }

  writeFileSync(path.join(mainDir, 'main.ts'), `import "${importPath}";`);
  execSync('ng build --source-map=true micro-dash-sizes', { cwd: rootDir });
}

async function inspect(): Promise<string | undefined> {
  let res: ExploreResult;
  try {
    res = await explore(path.join(bundleDir, 'main*.js'), {
      noBorderChecks: true,
    });
  } catch (e) {
    console.error(e);
    return undefined;
  }

  let lodash = 0;
  let microdash = 0;
  for (const [sourceFile, { size }] of Object.entries(res.bundles[0].files)) {
    if (sourceFile.includes('lodash')) {
      lodash += size;
    } else if (sourceFile.includes('micro-dash')) {
      microdash += size;
    }
  }
  let summary: string | undefined;
  if (lodash > 0) {
    summary = ` * - Lodash: ${lodash.toLocaleString()} bytes`;
  } else if (microdash > 0) {
    summary = ` * - Micro-dash: ${microdash.toLocaleString()} bytes`;
  }
  console.log(summary);
  return summary;
}

function updateComment(inputPath: string, summary: string): void {
  const { lib } = / - (?<lib>.*):/u.exec(summary)!.groups!;

  const relativePath = path.relative(appDir, inputPath);
  const baseName = relativePath.replace(/\.lodash|\.microdash/u, '');
  const sourcePath = path.join(sourceDir, baseName);

  let source = fs.readFileSync(sourcePath, 'utf8');
  source = source.replace(new RegExp(` \\* - ${lib}:.*`, 'u'), summary);
  fs.writeFileSync(sourcePath, source);
}
