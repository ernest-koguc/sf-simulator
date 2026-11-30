import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { writeExtensionZip } from './extension-zip.mjs';

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

const localBinary = join(homedir(), '.local', 'bin', 'sentry');
const sentry = process.env.SENTRY_CLI_PATH ?? (existsSync(localBinary) ? localBinary : 'sentry');
const directory = process.argv[2] ?? 'build/chromium';
const result = spawnSync(sentry, ['sourcemaps', 'upload', directory], {
  stdio: 'inherit',
  env: {
    ...process.env,
    SENTRY_ORG: 'ernest-koguc',
    SENTRY_PROJECT: 'sf-lab-extension',
  },
});

if (result.error) {
  throw result.error;
}
if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

const outputPath = resolve(directory);
const browser = basename(outputPath);
const archive = join(dirname(outputPath), 'zips', `${browser}.zip`);
if ((browser === 'chromium' || browser === 'firefox') && existsSync(archive)) {
  writeExtensionZip(outputPath, archive);
}
