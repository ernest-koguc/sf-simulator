import { computed, Injectable, signal, ValueEqualityFn, WritableSignal } from '@angular/core';
import {
  CharacterSave, CharacterStatus, DailyTask, DailyTaskReward, Dungeons, Equipment, EventType,
  Expedition, Guild, Pets, PortalProgress, Potion, ToiletState, Tower, Witch,
} from '../sfgame/SFGameModels';
import { Fightable, type ArenaOpponent } from '../sfgame/Fightable';

@Injectable({ providedIn: 'root' })
export class SessionManager {
  public sessions: WritableSignal<Record<string, SessionData>> = signal({});
  public currentId: WritableSignal<string | null> = signal(null);

  public readonly current = computed(() => {
    const id = this.currentId();
    return id === null ? null : this.sessions()[id] ?? null;
  });

  public readonly dungeons = this.select(session => session.dungeons);

  private readonly fightableInputs = this.select(
    ({ ownPlayerSave, ownItems, companionItems, tower, hasEternalPotion, potions, pets }) =>
      ({ ownPlayerSave, ownItems, companionItems, tower, hasEternalPotion, potions, pets }),
  );

  public readonly fightable = computed(() => {
    const inputs = this.fightableInputs();
    if (!inputs?.ownPlayerSave || !inputs.ownItems) {
      return null;
    }
    return new Fightable(inputs.ownPlayerSave, inputs.ownItems, inputs.companionItems,
      inputs.tower, inputs.hasEternalPotion, inputs.potions, inputs.pets);
  }, { equal: equalSessionValue });

  public select<T>(project: (session: SessionData) => T, equal: ValueEqualityFn<T | null> = equalSessionValue) {
    return computed(() => {
      const session = this.current();
      return session === null ? null : project(session);
    }, { equal });
  }

  public updateCurrent(update: (data: SessionData) => void) {
    const currentId = this.currentId();
    if (currentId === null) {
      return;
    }
    const currentData: SessionData = { ...(this.current() ?? createSessionData()) };
    update(currentData);
    this.sessions.update(sessions => ({ ...sessions, [currentId]: currentData }));
  }
}

function equalSessionValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) {
    return true;
  }
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object'
    || Object.getPrototypeOf(left) !== Object.getPrototypeOf(right)) {
    return false;
  }
  if (Array.isArray(left) && Array.isArray(right) && left.length !== right.length) {
    return false;
  }

  const leftFields = left as Record<string, unknown>;
  const rightFields = right as Record<string, unknown>;
  const keys = Object.keys(leftFields);
  return keys.length === Object.keys(rightFields).length && keys.every(key =>
    Object.hasOwn(rightFields, key) && equalSessionValue(leftFields[key], rightFields[key]));
}

export function createSessionData(): SessionData {
  return {
    playerName: null,
    server: null,
    ownPlayerSave: null,
    ownItems: null,
    companionItems: null,
    tower: null,
    dungeons: null,
    witch: null,
    pets: null,
    guild: null,
    portalProgress: null,
    activeEvents: null,
    dailyTasksRewards: null,
    dailyTasks: null,
    toiletState: null,
    characterStatus: null,
    hasEternalPotion: false,
    potions: [],
    wheelSpinsToday: null,
    diceGamesRemaining: null,
    arenaFightsToday: null,
    arenaOpponentIds: [],
    arenaOpponents: [],
    canAttackHydra: null,
    expedition: null,
  };
}

export type SessionData = {
  playerName: string | null;
  server: string | null;
  ownPlayerSave: CharacterSave | null;
  ownItems: Equipment | null;
  companionItems: { Bert: Equipment; Mark: Equipment; Kunigunde: Equipment } | null;
  tower: Tower | null;
  dungeons: Dungeons | null;
  witch: Witch | null;
  pets: Pets | null;
  guild: Guild | null;
  portalProgress: PortalProgress | null;
  activeEvents: EventType[] | null;
  dailyTasksRewards: DailyTaskReward[] | null;
  dailyTasks: DailyTask[] | null;
  toiletState: ToiletState | null;
  characterStatus: CharacterStatus | null;
  hasEternalPotion: boolean;
  potions: Potion[];
  wheelSpinsToday: number | null;
  diceGamesRemaining: number | null;
  arenaFightsToday: number | null;
  arenaOpponentIds: number[];
  arenaOpponents: ArenaOpponent[];
  canAttackHydra: boolean | null;
  expedition: Expedition[] | null;
};
