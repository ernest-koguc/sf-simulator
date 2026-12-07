import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeExtensionZip } from './extension-zip.mjs';

const sources = [
  'extension', 'scripts', 'src',
  '.postcssrc.json', 'angular.json', 'builders.json', 'components.json', 'package.json',
  'package-lock.json', 'README.md', 'tsconfig.json', 'tsconfig.app.json',
];
const staging = mkdtempSync(join(tmpdir(), 'sf-lab-firefox-source-'));
try {
  for (const source of sources) {
    cpSync(source, join(staging, source), { recursive: true });
  }
  writeExtensionZip(staging, 'build/store/zips/firefox-source.zip');
} finally {
  rmSync(staging, { recursive: true, force: true });
}
