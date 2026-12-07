import { createBuilder } from '@angular-devkit/architect';
import { buildApplication } from '@angular/build';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { writeExtensionZip } from './extension-zip.mjs';

export default createBuilder(async function* (options, context) {
  const outputPath = typeof options.outputPath === 'string' ? { base: options.outputPath } : options.outputPath;
  const outputRoot = resolve(context.workspaceRoot, outputPath.base);
  if (outputRoot === context.workspaceRoot) {
    yield { success: false, error: 'The extension output path must be different from the workspace root.' };
    return;
  }

  const browsers = process.env.SF_LAB_FIREFOX_ONLY === '1' ? ['firefox'] : ['chromium', 'firefox'];
  const staging = mkdtempSync(join(tmpdir(), 'sf-lab-build-'));
  const buildOptions = { ...options, outputPath: { ...outputPath, base: staging, browser: '' } };
  const controller = new AbortController();
  const stop = () => controller.abort();
  context.addTeardown(stop);
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);

  try {
    for await (const result of buildApplication(buildOptions, { ...context, signal: controller.signal })) {
      if (controller.signal.aborted) {
        break;
      }
      if (result.success) {
        try {
          packageExtensions(staging, outputRoot, browsers);
          for (const browser of browsers) {
            const directory = relative(context.workspaceRoot, join(outputRoot, browser));
            const archive = relative(context.workspaceRoot, join(outputRoot, 'zips', `${browser}.zip`));
            context.logger.info(`${directory} → ${archive}`);
          }
        } catch (error) {
          context.logger.error(error.message);
          yield { success: false };
          continue;
        }
      }
      yield result;
    }
  } finally {
    process.off('SIGINT', stop);
    process.off('SIGTERM', stop);
    rmSync(staging, { recursive: true, force: true });
  }
});

function packageExtensions(staging, outputRoot, browsers) {
  mkdirSync(outputRoot, { recursive: true });
  const pending = mkdtempSync(join(outputRoot, '.sf-lab-'));
  try {
    for (const browser of browsers) {
      const directory = join(pending, browser);
      cpSync(staging, directory, { recursive: true });
      if (browser === 'firefox') {
        const manifestPath = join(directory, 'manifest.json');
        const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
        manifest.browser_specific_settings = {
          gecko: {
            id: 'sf-lab@sfsimulator.xyz',
            strict_min_version: '140.0',
            data_collection_permissions: { required: ['websiteContent'] },
          },
        };
        writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
      }
      writeExtensionZip(directory, join(pending, `${browser}.zip`));
    }

    const zipDirectory = join(outputRoot, 'zips');
    mkdirSync(zipDirectory, { recursive: true });
    for (const browser of browsers) {
      const directory = join(outputRoot, browser);
      const archive = `${browser}.zip`;
      rmSync(directory, { recursive: true, force: true });
      renameSync(join(pending, browser), directory);
      renameSync(join(pending, archive), join(zipDirectory, archive));
    }
  } finally {
    rmSync(pending, { recursive: true, force: true });
  }
}
