import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideRefreshCw, lucideUndo2 } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { SessionManager } from '../../services/SessionManager';
import { classConfigurations, type MainAttribute } from '../../sfgame/ClassConfiguration';
import { AttributeType, type PetElement } from '../../sfgame/SFGameModels';
import { PetDungeonCardComponent } from './pet-dungeon-card.component';

const MAX_GLADIATOR_LEVEL = 15;
const habitatByAttribute: Record<MainAttribute, PetElement> = {
  [AttributeType.Strength]: 'Water',
  [AttributeType.Dexterity]: 'Light',
  [AttributeType.Intelligence]: 'Earth',
};
const attributeHabitats = Object.values(habitatByAttribute).sort();

@Component({
  selector: 'pet-tab',
  imports: [NgIcon, HlmButton, HlmInputImports, PetDungeonCardComponent],
  providers: [provideIcons({ lucideRefreshCw, lucideUndo2 })],
  templateUrl: './pet-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PetTabComponent {
  private readonly sessions = inject(SessionManager);
  readonly active = input.required<boolean>();

  protected readonly maxGladiatorLevel = MAX_GLADIATOR_LEVEL;
  protected readonly habitats = this.sessions.select(({ pets, ownPlayerSave }) => {
    if (!pets) {
      return null;
    }

    const primary = ownPlayerSave
      ? habitatByAttribute[classConfigurations[ownPlayerSave.Class].mainAttribute]
      : 'Light';
    const order: PetElement[] = [primary, 'Shadow', 'Fire', ...attributeHabitats.filter(element => element !== primary)];
    return [...pets.Habitats].sort((left, right) => order.indexOf(left.element) - order.indexOf(right.element));
  });
  protected readonly allDefeated = computed(() => this.habitats()?.every(habitat => habitat.defeated === 20) ?? false);
  protected readonly syncedGladiatorLevel = this.sessions.select(({ tower }) => tower?.Underworld.Gladiator ?? 0);
  protected readonly gladiatorLevel = linkedSignal<number | null>(() => {
    this.sessions.currentId();
    return this.syncedGladiatorLevel() ?? 0;
  });
  protected readonly gladiatorLevels = computed(() => {
    const level = this.gladiatorLevel();
    if (level === null || !Number.isInteger(level) || level < 0 || level > MAX_GLADIATOR_LEVEL) {
      return [];
    }
    return Array.from({ length: Math.min(5, MAX_GLADIATOR_LEVEL - level + 1) }, (_, index) => level + index);
  });
  protected readonly refresh = signal(0);

  protected updateGladiatorLevel(level: number): void {
    this.gladiatorLevel.set(Number.isNaN(level) ? null : level);
  }

  protected rerun(): void {
    this.refresh.update(count => count + 1);
  }
}
