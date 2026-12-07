import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, ErrorHandler, provideZonelessChangeDetection } from '@angular/core';
import { ExtensionErrorHandler, sentryHttpInterceptor } from './monitoring/sentry';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideHttpClient(withInterceptors([sentryHttpInterceptor])),
    { provide: ErrorHandler, useClass: ExtensionErrorHandler },
  ]
};
