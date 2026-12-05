/// <reference types="chrome" />
import { ChangeDetectionStrategy, Component, type EffectCleanupRegisterFn, ViewEncapsulation, afterRenderEffect, computed, inject, signal, untracked, viewChild } from '@angular/core';
import { HlmBadge } from '@spartan-ng/helm/badge';
import manifest from '../../extension/manifest.json';
import { SFGameRequest } from './sfgame/SFGameModels';
import { SFGameRequestHandler } from './services/SFGameRequestHandler';
import { DungeonSimulator } from './services/DungeonSimulator';
import { SessionManager } from './services/SessionManager';
import { SettingsService } from './services/SettingsService';
import type { WindowPosition } from './storage/SfLabDatabase';
import { ArenaTabComponent } from './tabs/arena-tab/arena-tab.component';
import { DungeonTabComponent } from './tabs/dungeon-tab/dungeon-tab.component';
import { DailiesTabComponent } from './tabs/dailies-tab/dailies-tab.component';
import { lucideHistory, lucideHome, lucideMaximize2, lucideMinus, lucideSettings } from '@ng-icons/lucide';
import { provideIcons, NgIcon } from '@ng-icons/core';
import {
  CdkDrag,
  CdkDragEnd,
  CdkDragHandle,
} from '@angular/cdk/drag-drop';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { SfLabLogo } from './sf-lab-logo/sf-lab-logo.component';
import { captureExtensionError } from './monitoring/sentry';
import { HomeTabComponent } from './tabs/home-tab/home-tab.component';
import { TabContentComponent } from './tabs/tab-content/tab-content.component';
import { LogsTabComponent } from './tabs/logs-tab/logs-tab.component';
import { SettingsTabComponent } from './tabs/settings-tab/settings-tab.component';

@Component({
  selector: 'sf-lab',
  imports: [
    SfLabLogo,
    NgIcon,
    HlmBadge,
    HlmButtonImports,
    HlmTabsImports,
    HomeTabComponent,
    DungeonTabComponent,
    ArenaTabComponent,
    DailiesTabComponent,
    LogsTabComponent,
    SettingsTabComponent,
    CdkDrag,
    CdkDragHandle,
    TabContentComponent
  ],
  providers: [provideIcons({ lucideHistory, lucideHome, lucideMaximize2, lucideMinus, lucideSettings })],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  encapsulation: ViewEncapsulation.ShadowDom,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  public readonly version = manifest.version;

  public dungeonTab = viewChild(DungeonTabComponent);

  public tracker = inject(SFGameRequestHandler);
  public dungeonSimulator = inject(DungeonSimulator);
  public sessionManager = inject(SessionManager);
  public readonly settings = inject(SettingsService);
  public readonly minimized = signal(true);

  private readonly windowDrag = viewChild(CdkDrag);

  public loggedInAs = computed(() => this.sessionManager.current()?.playerName);
  private last = Promise.resolve();

  constructor() {
    afterRenderEffect({
      mixedReadWrite: (onCleanup) => {
        const drag = this.windowDrag();
        if (!drag) {
          return;
        }

        if (this.minimized()) {
          this.positionMinimizedBar(drag);
        } else {
          this.observeWindowSize(drag, onCleanup);
        }
      },
    });

    document.addEventListener('SFCommand' as any, async (event: CustomEvent) => {
      this.last = this.last.then(() => this.queueCommand(event.detail)).catch((error) => {
        captureExtensionError(error, 'game-response');
        console.error('SFLab: Error while processing SFCommand: ' + error);
        console.error("Logging before rethrow:", error.stack);
        console.error(JSON.stringify(event.detail));
      });
    });
  }

  public savePosition(event: CdkDragEnd): void {
    const drag = event.source;
    const element = drag.getRootElement();
    const boundary = element.parentElement;

    if (!boundary) {
      return;
    }

    if (this.minimized()) {
      const barRect = element.getBoundingClientRect();
      const boundaryRect = boundary.getBoundingClientRect();
      const availableHeight = boundaryRect.height - barRect.height;
      if (availableHeight > 0) {
        this.settings.setMinimizedPosition((barRect.top - boundaryRect.top) / availableHeight);
      }
      this.positionMinimizedBar(drag);
      return;
    }

    const position = drag.getFreeDragPosition();
    const space = this.getAvailableSpace(element, boundary);
    const current = this.settings.position();

    this.settings.setPosition({
      x: space.x > 0 ? position.x / space.x : current?.x ?? 1,
      y: space.y > 0 ? position.y / space.y : current?.y ?? 0,
    });
  }

  private positionMinimizedBar(drag: CdkDrag): void {
    const position = this.settings.minimizedPosition();
    drag.getRootElement().style.setProperty('--minimized-position', `${position * 100}%`);
    drag.setFreeDragPosition({ x: 0, y: 0 });
  }

  private observeWindowSize(drag: CdkDrag, onCleanup: EffectCleanupRegisterFn): void {
    const element = drag.getRootElement();
    const boundary = element.parentElement;

    if (!boundary) {
      return;
    }

    const settingsReady = this.settings.ready();
    const updatePosition = () => {
      if (boundary.clientWidth === 0 || boundary.clientHeight === 0) {
        return;
      }

      const space = this.getAvailableSpace(element, boundary);
      const initialPosition = { x: Math.max(0, space.x - 24), y: Math.min(space.y, 80) };
      if (settingsReady) {
        this.settings.initializePosition(initialPosition, space);
      }

      const position = this.settings.position();
      drag.setFreeDragPosition(position ? { x: position.x * space.x, y: position.y * space.y } : initialPosition);
    };

    const observer = new ResizeObserver(updatePosition);
    observer.observe(boundary);
    observer.observe(element);
    onCleanup(() => observer.disconnect());
    untracked(updatePosition);
  }

  private getAvailableSpace(element: HTMLElement, boundary: HTMLElement): WindowPosition {
    return {
      x: Math.max(0, boundary.clientWidth - element.offsetWidth),
      y: Math.max(0, boundary.clientHeight - element.offsetHeight),
    };
  }

  private async queueCommand(gameRequest: SFGameRequest) {
    await this.tracker.digestResponse(gameRequest)
  }
}
