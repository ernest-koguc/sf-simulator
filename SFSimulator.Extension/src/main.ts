import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';
import { SFGameRequest } from './app/sfgame/SFGameModels';
import { captureExtensionError, initializeSentry } from './app/monitoring/sentry';
import { GameDataPreferences } from './app/services/GameDataPreferences';
import { SFGameRequestHandler } from './app/services/SFGameRequestHandler';

initializeSentry();

const application = bootstrapApplication(AppComponent, appConfig)
  .catch((err) => {
    captureExtensionError(err, 'bootstrap');
    console.error(err);
  });

const gameFetch = window.fetch.bind(window);
let pendingResponse = Promise.resolve();

window.fetch = async (...args) => {
  const response = await gameFetch(...args);
  if (!response.ok || !response.url || response.bodyUsed || response.body?.locked) {
    return response;
  }

  const url = new URL(response.url);
  const server = /^([a-z0-9-]+)\.sfgame\.([a-z]+)$/.exec(url.hostname);
  const req = url.searchParams.get('req');
  if (url.protocol === 'https:' && url.pathname === '/cmd.php' && server && req) {
    const app = await application;
    const preferences = app?.injector.get(GameDataPreferences);
    if (app && preferences && (!preferences.ready() || preferences.mode() !== null)) {
      const request = response.clone();
      pendingResponse = pendingResponse.then(async () => {
        await preferences.initialized;
        if (preferences.mode() === null) {
          void request.body?.cancel().catch(() => undefined);
          return;
        }
        const gameRequest = await readGameResponse(request, req, `${server[1]}_${server[2]}`);
        await app.injector.get(SFGameRequestHandler).digestResponse(gameRequest);
      }).catch(error => {
        captureExtensionError(error, 'game-response');
      });
    }
  }

  return response;
};

async function readGameResponse(response: Response, req: string, server: string): Promise<SFGameRequest> {
  const body = (await response.text()).replace(/^[^a-z]+|\|+$/gi, '');

  const dictionary: { [key: string]: string } = {};
  const data = body.split('&').reduce((model, item) => {
    const [key, ...val] = item.split(':');

    const normalizedKey = key.replace(/\(\d+?\)| /g, '').split('.')[0].toLowerCase();
    if (normalizedKey === 'otherplayerachievement' && val[0]?.startsWith('achievement')) {
      val.splice(0, 1);
    }

    model[normalizedKey] = val.join(':');

    return model;
  }, dictionary);

  return { req, params: null, data, server };
}
