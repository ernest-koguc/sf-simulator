import { computed, inject, Injectable } from '@angular/core';
import { SessionManager } from './SessionManager';
import { ScrollType, type Equipment } from '../sfgame/SFGameModels';

@Injectable({ providedIn: 'root' })
export class WarningService {
  private readonly sessions = inject(SessionManager);
  private readonly unlockedScrolls = this.sessions.select(({ ownPlayerSave, witch }) =>
    (ownPlayerSave?.Level ?? 0) >= 66 ? witch?.Scrolls ?? [] : [],
  );

  readonly playerScrollWarning = computed(() =>
    this.getScrollWarning('Player', this.sessions.current()?.ownItems),
  );

  readonly dungeonWarnings = computed(() => {
    const items = this.sessions.current()?.companionItems;
    return [
      this.playerScrollWarning(),
      this.getScrollWarning('Bert', items?.Bert),
      this.getScrollWarning('Mark', items?.Mark),
      this.getScrollWarning('Kunigunde', items?.Kunigunde),
    ].filter(warning => warning !== null);
  });

  private getScrollWarning(name: string, equipment: Equipment | null | undefined): string | null {
    const scrolls = this.unlockedScrolls();
    const weapon = scrolls?.includes(ScrollType.Crit) && !equipment?.Wpn1.HasEnchantment && !equipment?.Wpn2?.HasEnchantment;
    const gloves = scrolls?.includes(ScrollType.Reaction) && !equipment?.Hand.HasEnchantment;
    if (!weapon && !gloves) {
      return null;
    }

    const missing = weapon && gloves ? 'Weapon and Gloves' : weapon ? 'Weapon' : 'Gloves';
    return `${name} is missing ${missing} scroll`;
  }
}
