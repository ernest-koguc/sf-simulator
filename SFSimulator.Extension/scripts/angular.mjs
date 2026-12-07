import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const [command, ...args] = process.argv.slice(2);
const firefoxOnly = command === 'build:firefox';
const storeBuild = command === 'build:store';

if (!storeBuild && existsSync('.env.local')) {
  process.loadEnvFile('.env.local');
}

const defines = ['SENTRY_DSN', 'SENTRY_RELEASE'].map(name =>
  `--define=${name}=${JSON.stringify(storeBuild ? '' : process.env[name] ?? '')}`);
const result = spawnSync(process.execPath,
  ['node_modules/@angular/cli/bin/ng.js', firefoxOnly || storeBuild ? 'build' : command, ...args, ...defines], {
    stdio: 'inherit',
    env: { ...process.env, SF_LAB_FIREFOX_ONLY: firefoxOnly ? '1' : '0' },
  });

if (result.error) {
  throw result.error;
}
process.exit(result.status ?? 1);
