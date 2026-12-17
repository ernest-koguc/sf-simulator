import { computed, inject, Injectable, signal } from '@angular/core';
import { SfLabDatabase, type WindowPosition, type WindowSettings } from '../storage/SfLabDatabase';
import { type Keybinding, normalizeKeybinding } from '../shared/keybinding/keybinding';

export const MIN_TAB_HEIGHT = 200;
export const MIN_WINDOW_OPACITY = 0.45;

const DEFAULT_SETTINGS: WindowSettings = {
  position: null,
  minimizedPosition: 0.75,
  opacity: 0.9,
  maxHeight: 460,
  windowShortcut: { key: 'e', ctrlKey: true, altKey: false, shiftKey: false, metaKey: false },
  dungeonColumnVisibility: {},
  dungeonColumnWidths: {},
};

@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly database = inject(SfLabDatabase);
  private readonly settings = signal<WindowSettings>(DEFAULT_SETTINGS);
  private readonly loaded = signal(false);
  private pendingChanges?: Partial<WindowSettings>;
  private saveQueue = this.load();

  public readonly ready = this.loaded.asReadonly();
  public readonly position = computed(() => this.settings().position);
  public readonly minimizedPosition = computed(() => this.settings().minimizedPosition);
  public readonly opacity = computed(() => this.settings().opacity);
  public readonly height = computed(() => this.settings().maxHeight);
  public readonly windowShortcut = computed(() => {
    const shortcut = this.settings().windowShortcut;
    return shortcut === 'disabled' ? null : shortcut;
  });
  public readonly dungeonColumnVisibility = computed(() => this.settings().dungeonColumnVisibility);
  public readonly dungeonColumnWidths = computed(() => this.settings().dungeonColumnWidths);

  public initializePosition(initialPosition: WindowPosition, availableSpace: WindowPosition): void {
    if (this.position() !== null) {
      return;
    }

    this.setPosition({
      x: availableSpace.x > 0 ? initialPosition.x / availableSpace.x : 1,
      y: availableSpace.y > 0 ? initialPosition.y / availableSpace.y : 0,
    });
  }

  public setPosition(position: WindowPosition): void {
    const normalized = normalizePosition(position);
    if (normalized) {
      this.save({ position: normalized });
    }
  }

  public setMinimizedPosition(position: number): void {
    if (Number.isFinite(position)) {
      this.save({ minimizedPosition: clampPosition(position) });
    }
  }

  public setOpacity(opacity: number): void {
    if (Number.isFinite(opacity)) {
      this.save({ opacity: normalizeOpacity(opacity) });
    }
  }

  public setHeight(height: number): void {
    if (Number.isFinite(height)) {
      this.save({ maxHeight: normalizeHeight(height) });
    }
  }

  public setWindowShortcut(shortcut: Keybinding | null): void {
    this.save({ windowShortcut: normalizeKeybinding(shortcut) ?? 'disabled' });
  }

  public setDungeonColumnVisibility(dungeonColumnVisibility: WindowSettings['dungeonColumnVisibility']): void {
    this.save({ dungeonColumnVisibility });
  }

  public setDungeonColumnWidths(dungeonColumnWidths: WindowSettings['dungeonColumnWidths']): void {
    this.save({ dungeonColumnWidths });
  }

  private async load(): Promise<void> {
    try {
      const saved = await this.readAndUpdate();
      this.settings.set({ ...saved, ...this.pendingChanges });
    } catch {
    } finally {
      this.loaded.set(true);
    }
  }

  private save(changes: Partial<WindowSettings>): void {
    this.settings.update(current => ({ ...current, ...changes }));
    this.pendingChanges = { ...this.pendingChanges, ...changes };
    this.saveQueue = this.saveQueue.then(() => this.flushChanges());
  }

  private async flushChanges(): Promise<void> {
    const changes = this.pendingChanges;
    if (!changes) {
      return;
    }

    this.pendingChanges = undefined;
    try {
      await this.readAndUpdate(changes);
    } catch {
      this.pendingChanges = { ...changes, ...(this.pendingChanges ?? {}) };
    }
  }

  private async readAndUpdate(changes?: Partial<WindowSettings>): Promise<WindowSettings> {
    const database = await this.database.open();
    const transaction = database.transaction('settings', 'readwrite');
    const [settings] = await Promise.all([
      transaction.store.get('window').then(async stored => {
        const settings = { ...normalizeSettings(stored), ...changes };
        if (!stored || changes) {
          await transaction.store.put(settings, 'window');
        }
        return settings;
      }),
      transaction.done,
    ]);

    return settings;
  }
}

function normalizeSettings(saved: Partial<WindowSettings> | undefined): WindowSettings {
  return {
    position: normalizePosition(saved?.position),
    minimizedPosition: typeof saved?.minimizedPosition === 'number' && Number.isFinite(saved.minimizedPosition)
      ? clampPosition(saved.minimizedPosition)
      : DEFAULT_SETTINGS.minimizedPosition,
    opacity: typeof saved?.opacity === 'number' && Number.isFinite(saved.opacity)
      ? normalizeOpacity(saved.opacity)
      : DEFAULT_SETTINGS.opacity,
    maxHeight: typeof saved?.maxHeight === 'number' && Number.isFinite(saved.maxHeight)
      ? normalizeHeight(saved.maxHeight)
      : DEFAULT_SETTINGS.maxHeight,
    windowShortcut: saved?.windowShortcut === 'disabled'
      ? 'disabled'
      : normalizeKeybinding(saved?.windowShortcut) ?? DEFAULT_SETTINGS.windowShortcut,
    dungeonColumnVisibility: Object.fromEntries(
      Object.entries(saved?.dungeonColumnVisibility ?? {}).filter(([id, visible]) => id !== 'name' && typeof visible === 'boolean'),
    ),
    dungeonColumnWidths: Object.fromEntries(
      Object.entries(saved?.dungeonColumnWidths ?? {}).filter(([, width]) => Number.isFinite(width) && width >= 0),
    ),
  };
}

function normalizePosition(position: WindowPosition | null | undefined): WindowPosition | null {
  if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) {
    return null;
  }

  return {
    x: clampPosition(position.x),
    y: clampPosition(position.y),
  };
}

function clampPosition(position: number): number {
  return Math.min(1, Math.max(0, position));
}

function normalizeOpacity(opacity: number): number {
  return Math.min(1, Math.max(MIN_WINDOW_OPACITY, opacity));
}

function normalizeHeight(height: number): number {
  return Math.max(MIN_TAB_HEIGHT, Math.round(height));
}
