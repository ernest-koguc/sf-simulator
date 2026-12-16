import { OverlayContainer } from '@angular/cdk/overlay';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, ErrorHandler, Injectable, provideZonelessChangeDetection } from '@angular/core';
import { ExtensionErrorHandler, sentryHttpInterceptor } from './monitoring/sentry';

@Injectable()
class SfLabOverlayContainer extends OverlayContainer {
  protected override _createContainer(): void {
    super._createContainer();
    const overlay = this._document.querySelector('sf-lab')?.shadowRoot?.querySelector('.extension-overlay');
    if (overlay && this._containerElement) {
      overlay.appendChild(this._containerElement);
    }
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideHttpClient(withInterceptors([sentryHttpInterceptor])),
    { provide: ErrorHandler, useClass: ExtensionErrorHandler },
    { provide: OverlayContainer, useClass: SfLabOverlayContainer },
  ]
};
