import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { SfLabDatabase, isGameDataMode, type GameDataMode } from '../storage/SfLabDatabase';

@Injectable({ providedIn: 'root' })
export class GameDataPreferences {
  private readonly database = inject(SfLabDatabase);
  private readonly channel = new BroadcastChannel('sf-lab.game-data');
  private readonly choice = signal<GameDataMode | null>(null);
  private readonly loaded = signal(false);
  private pendingWrites = 0;
  readonly initialized = this.load().finally(() => this.loaded.set(true));
  private queue = this.initialized;

  readonly ready = this.loaded.asReadonly();
  readonly mode = this.choice.asReadonly();
  readonly simulationsEnabled = computed(() => this.mode() === 'simulations');

  constructor() {
    this.channel.onmessage = () => {
      this.queue = this.queue.then(() => this.load());
    };
    inject(DestroyRef).onDestroy(() => this.channel.close());
  }

  setSimulations(enabled: boolean, event: Event): void {
    if (!event.isTrusted) {
      return;
    }

    const choice = enabled ? 'simulations' : 'tracker';
    this.choice.set(choice);
    this.pendingWrites++;
    this.queue = this.queue.then(async () => {
      try {
        const database = await this.database.open();
        await database.put('game-data', choice, 'mode');
        this.channel.postMessage(null);
      } catch { } finally {
        this.pendingWrites--;
      }
    });
  }

  private async load(): Promise<void> {
    try {
      const database = await this.database.open();
      const mode = await database.get('game-data', 'mode');
      if (!this.pendingWrites) {
        this.choice.set(isGameDataMode(mode) ? mode : null);
      }
    } catch { }
  }
}
