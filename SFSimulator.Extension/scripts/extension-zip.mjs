import { readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { zipSync } from 'fflate';

export function writeExtensionZip(directory, destination) {
  const entries = readdirSync(directory, { recursive: true, withFileTypes: true });
  const files = Object.fromEntries(entries
    .filter(entry => entry.isFile() && !entry.name.endsWith('.map'))
    .map(entry => {
      const path = join(entry.parentPath, entry.name);
      return [relative(directory, path).split(sep).join('/'), readFileSync(path)];
    }));
  const archive = zipSync(files);
  const temporary = `${destination}.${process.pid}.tmp`;
  try {
    writeFileSync(temporary, archive);
    renameSync(temporary, destination);
  } finally {
    rmSync(temporary, { force: true });
  }
}
