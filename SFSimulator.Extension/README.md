# SF Lab browser extension

Run `npm ci` in this directory to install the build dependencies.

Run `npm run build` to build Chromium and Firefox in one step. Use `npm run build:firefox` for a Firefox-only build.

Run `npm run build -- --watch` to rebuild both extensions and ZIPs when files change. Use `npm run watch` for the same workflow with Angular's development configuration. Reload the extension in the browser after a rebuild.

| Browser | Load the extension |
| --- | --- |
| Chrome | Open `chrome://extensions`, enable Developer mode, and select `build/chromium` with **Load unpacked**. |
| Firefox | Open `about:debugging#/runtime/this-firefox` and select `build/firefox/manifest.json` with **Load Temporary Add-on**. |

The ZIPs are `build/zips/chromium.zip` and `build/zips/firefox.zip`. Use `--output-path <directory>` to choose a different location for `chromium`, `firefox`, and `zips`.

Open or reload `https://play.sfgame.net/` to see the SF Lab overlay. Firefox unloads temporary add-ons when it restarts. A permanent Firefox install requires a signed package.

For Sentry source maps, run `npm run sentry:sourcemaps` for Chromium and `npm run sentry:sourcemaps -- build/firefox` for Firefox. Each upload refreshes the corresponding ZIP with the updated JavaScript.

## Store releases and Firefox source review

Use Linux, Node.js 24.21.0 and npm 11.19.0. From the directory containing `package.json`, run `npm ci` and then `npm run build:store`. Dependencies come from the npm registry and are pinned by `package-lock.json`. The build needs no credentials or environment file.

The build produces `build/store/zips/chromium.zip` for Chrome, `build/store/zips/firefox.zip` for Firefox, and `build/store/zips/firefox-source.zip` for Mozilla’s source review. The browser packages use the production simulation endpoint and disable client-side Sentry reporting. The matching unpacked Firefox build is at `build/store/firefox`.

See [store submission copy and instructions](docs/store-submission.md) and the [SF Lab privacy policy](docs/privacy-policy.md).
