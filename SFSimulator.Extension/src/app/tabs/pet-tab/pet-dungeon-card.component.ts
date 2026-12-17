import { PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideUndo2 } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { catchError, map, of, startWith, switchMap, timer } from 'rxjs';
import { GameDataPreferences } from '../../services/GameDataPreferences';
import { PetSimulator, type PetSimulationInput } from '../../services/PetSimulator';
import { SessionManager } from '../../services/SessionManager';
import { getSimulationErrorMessage } from '../../services/SimulationErrors';
import type { PetElement, PetHabitat } from '../../sfgame/SFGameModels';
import { getWinRateHue } from '../simulation-table';
import { petNames } from './pet-names';

const MAX_PET_LEVEL = 200;
const PETS_PER_HABITAT = 20;
const mainAttributePerLevel = [
  10, 11, 12, 13, 14,
  16, 18, 20, 25, 30,
  35, 40, 50, 60, 70,
  80, 100, 130, 160, 160,
];
const numberFields = [
  { key: 'level', label: 'Pet Level', min: 1, max: MAX_PET_LEVEL },
  { key: 'pack', label: 'Pack', min: 0, max: PETS_PER_HABITAT },
  { key: 'at100Level', label: 'Pets at 100+', min: 0, max: PETS_PER_HABITAT },
] as const;
type NumberField = typeof numberFields[number]['key'];
type Matchup = Omit<PetSimulationInput, NumberField> & Record<NumberField, number | null>;
type PetSimulationRequest = {
  sessionId: string;
  element: PetElement;
  matchup: PetSimulationInput;
  gladiatorLevels: readonly number[];
  refresh: number;
};

const elementColors: Record<PetElement, string> = {
  Shadow: 'border-purple-400/50 text-purple-300',
  Light: 'border-yellow-300/50 text-yellow-200',
  Earth: 'border-green-500/50 text-green-300',
  Fire: 'border-orange-500/50 text-orange-300',
  Water: 'border-blue-500/50 text-blue-300',
};

function sameMatchup(left: Matchup, right: Matchup): boolean {
  return left.position === right.position && left.opponentPosition === right.opponentPosition
    && numberFields.every(({ key }) => left[key] === right[key]);
}

@Component({
  selector: 'pet-dungeon-card',
  imports: [NgIcon, HlmButton, HlmInputImports, HlmSelectImports, HlmSpinner, PercentPipe],
  providers: [provideIcons({ lucideUndo2 })],
  templateUrl: './pet-dungeon-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PetDungeonCardComponent {
  private readonly sessions = inject(SessionManager);
  private readonly simulator = inject(PetSimulator);
  private readonly gameData = inject(GameDataPreferences);

  readonly habitat = input.required<PetHabitat>();
  readonly active = input.required<boolean>();
  readonly gladiatorLevels = input.required<readonly number[]>();
  readonly refresh = input.required<number>();

  protected readonly numberFields = numberFields;
  protected readonly getWinRateHue = getWinRateHue;
  protected readonly colors = computed(() => elementColors[this.habitat().element]);
  protected readonly defeated = computed(() => this.habitat().defeated === PETS_PER_HABITAT);
  protected readonly pets = computed(() => {
    const { element, levels } = this.habitat();
    return petNames[element].map((name, index) => ({ name, position: index + 1, level: levels[index] }));
  });
  protected readonly obtainedPets = computed(() => this.pets().filter(pet => pet.level >= 1));
  protected readonly remainingOpponents = computed(() => this.pets().slice(this.habitat().defeated));
  protected readonly petLabel = (position: number) => `${position}. ${petNames[this.habitat().element][position - 1]}`;
  protected readonly defaults = computed<Matchup>(() => {
    const obtained = this.obtainedPets();
    const [best] = [...obtained].sort((left, right) => {
      const leftBaseMainAttribute = mainAttributePerLevel[left.position - 1] * (left.level + 1);
      const rightBaseMainAttribute = mainAttributePerLevel[right.position - 1] * (right.level + 1);
      return rightBaseMainAttribute - leftBaseMainAttribute || right.level - left.level || right.position - left.position;
    });
    return {
      position: best?.position ?? 0,
      level: best?.level ?? null,
      pack: obtained.length,
      at100Level: obtained.filter(pet => pet.level >= 100).length,
      opponentPosition: this.habitat().defeated + 1,
    };
  }, { equal: sameMatchup });
  protected readonly matchup = linkedSignal(() => {
    this.sessions.currentId();
    return this.defaults();
  });
  protected readonly edited = computed(() => !sameMatchup(this.matchup(), this.defaults()));
  protected readonly invalid = computed(() => numberFields.some(({ key, min, max }) => {
    const value = this.matchup()[key];
    return value === null || !Number.isInteger(value) || value < min || value > max;
  }));

  private readonly request = linkedSignal({
    source: () => ({
      sessionId: this.sessions.currentId(),
      enabled: this.gameData.simulationsEnabled(),
      active: this.active(),
    }),
    computation: ({ sessionId, enabled, active }, previous): PetSimulationRequest | null => {
      if (!sessionId || !enabled) {
        return null;
      }
      if (!active) {
        const lastRequest = previous?.value;
        return lastRequest?.sessionId === sessionId ? lastRequest : null;
      }

      const gladiatorLevels = this.gladiatorLevels();
      if (this.defeated() || !this.obtainedPets().length || !gladiatorLevels.length || this.invalid()) {
        return null;
      }
      const { position, level, pack, at100Level, opponentPosition } = this.matchup();
      if (level === null || pack === null || at100Level === null) {
        return null;
      }
      return {
        sessionId,
        element: this.habitat().element,
        matchup: { position, level, pack, at100Level, opponentPosition },
        gladiatorLevels,
        refresh: this.refresh(),
      };
    },
    equal: (left, right) => left === right || (left !== null && right !== null
      && left.sessionId === right.sessionId && left.element === right.element && left.refresh === right.refresh
      && sameMatchup(left.matchup, right.matchup)
      && left.gladiatorLevels.length === right.gladiatorLevels.length
      && left.gladiatorLevels.every((level, index) => level === right.gladiatorLevels[index])),
  });

  private readonly response = toSignal(toObservable(this.request).pipe(
    switchMap(request => request ? timer(400).pipe(
      switchMap(() => this.simulator.simulate(request.element, request.matchup, request.gladiatorLevels)),
      map(ratios => ({
        request,
        status: 'success' as const,
        results: request.gladiatorLevels.map(level => ({ level, winRatio: ratios[level] })),
      })),
      catchError((error: unknown) => of({
        request,
        status: 'error' as const,
        message: getSimulationErrorMessage(error, 'pet dungeons'),
      })),
      startWith({ request, status: 'loading' as const }),
    ) : of(null)),
  ));
  protected readonly simulation = computed(() => {
    const response = this.response();
    return response?.request === this.request() ? response : null;
  });

  protected choosePet(position: number | null | undefined): void {
    const pet = this.obtainedPets().find(pet => pet.position === position);
    if (pet) {
      this.matchup.update(matchup => ({ ...matchup, position: pet.position, level: pet.level }));
    }
  }

  protected chooseOpponent(opponentPosition: number | null | undefined): void {
    if (opponentPosition != null) {
      this.matchup.update(matchup => ({ ...matchup, opponentPosition }));
    }
  }

  protected editNumber(field: NumberField, value: number): void {
    this.matchup.update(matchup => ({ ...matchup, [field]: Number.isNaN(value) ? null : value }));
  }
}
