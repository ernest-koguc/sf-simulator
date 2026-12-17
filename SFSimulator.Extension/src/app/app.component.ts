/// <reference types="chrome" />
import { ChangeDetectionStrategy, Component, type EffectCleanupRegisterFn, ViewEncapsulation, afterRenderEffect, computed, inject, signal, untracked, viewChild } from '@angular/core';
import { HlmBadge } from '@spartan-ng/helm/badge';
import manifest from '../../extension/manifest.json';
import { GameDataPreferences } from './services/GameDataPreferences';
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
import { HomeTabComponent } from './tabs/home-tab/home-tab.component';
import { TabContentComponent } from './tabs/tab-content/tab-content.component';
import { SettingsTabComponent } from './tabs/settings-tab/settings-tab.component';
import { HlmLead } from '@spartan-ng/helm/typography';
import { PetTabComponent } from './tabs/pet-tab/pet-tab.component';
import { keybindingLabels, matchesKeybinding } from './shared/keybinding/keybinding';

@Component({
  selector: 'sf-lab',
  imports: [
    SfLabLogo,
    NgIcon,
    HlmBadge,
    HlmButtonImports,
    HlmTabsImports,
    HlmLead,
    HomeTabComponent,
    DungeonTabComponent,
    ArenaTabComponent,
    PetTabComponent,
    DailiesTabComponent,
    SettingsTabComponent,
    CdkDrag,
    CdkDragHandle,
    TabContentComponent
  ],
  providers: [provideIcons({ lucideHistory, lucideHome, lucideMaximize2, lucideMinus, lucideSettings })],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  host: {
    '[attr.data-window-shortcut]': "settings.windowShortcut() ? '' : null",
    '(window:keydown)': 'onWindowShortcut($event)',
    '(window:sf-lab-keydown)': 'onWindowShortcut($event)',
  },
  encapsulation: ViewEncapsulation.ShadowDom,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  public readonly version = manifest.version;

  public dungeonTab = viewChild(DungeonTabComponent);

  public sessionManager = inject(SessionManager);
  public readonly settings = inject(SettingsService);
  protected readonly gameData = inject(GameDataPreferences);
  protected readonly activeTab = signal('home');
  private readonly minimized = signal<boolean | null>(null);
  protected readonly isMinimized = computed(() => this.minimized() ?? (this.gameData.mode() !== null));
  protected readonly windowToggleTitle = computed(() => {
    const action = this.isMinimized() ? 'Restore SF Lab' : 'Minimize SF Lab';
    const shortcut = this.settings.windowShortcut();
    return shortcut ? `${action} (${keybindingLabels(shortcut).join(' + ')})` : action;
  });

  private readonly windowDrag = viewChild(CdkDrag);

  public loggedInAs = computed(() => this.sessionManager.current()?.playerName);

  constructor() {
    afterRenderEffect({
      mixedReadWrite: (onCleanup) => {
        const drag = this.windowDrag();
        if (!drag || !this.gameData.ready()) {
          return;
        }

        if (this.isMinimized()) {
          this.positionMinimizedBar(drag);
        } else {
          this.observeWindowSize(drag, onCleanup);
        }
      },
    });
  }

  protected toggleMinimized(): void {
    this.minimized.set(!this.isMinimized());
  }

  protected onWindowShortcut(event: Event): void {
    const shortcut = this.settings.windowShortcut();
    if (!shortcut || !this.gameData.ready() || !(event instanceof KeyboardEvent)
      || event.defaultPrevented || !matchesKeybinding(event, shortcut)) {
      return;
    }

    const target = event.composedPath()[0];
    if (target instanceof HTMLElement && (target.isContentEditable
      || target.matches('input, textarea, select, [role="textbox"], [role="slider"], [data-keybinding-recording]'))) {
      return;
    }
    if ((event.key === ' ' || event.key === 'Enter') && !event.ctrlKey && !event.altKey && !event.metaKey
      && target instanceof Element && target.closest('button, a[href], summary')) {
      return;
    }

    event.preventDefault();
    if (!event.repeat) {
      this.toggleMinimized();
    }
  }

  protected chooseGameDataMode(simulations: boolean, event: Event): void {
    this.gameData.setSimulations(simulations, event);
    this.minimized.set(false);
  }

  public savePosition(event: CdkDragEnd): void {
    const drag = event.source;
    const element = drag.getRootElement();
    const boundary = element.parentElement;

    if (!boundary) {
      return;
    }

    if (this.isMinimized()) {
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
}
