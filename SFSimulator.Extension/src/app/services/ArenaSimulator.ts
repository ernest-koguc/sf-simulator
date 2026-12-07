import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, filter, map, of, startWith, switchMap, takeUntil } from 'rxjs';
import { environment } from '../../environments/environment';
import { PlayerFighter } from '../sfgame/Fightable';
import { debounceWithMaxWait } from '../utils/debounceWithMaxWait';
import { GameDataPreferences } from './GameDataPreferences';
import { SessionManager } from './SessionManager';
import { getSimulationErrorMessage } from './SimulationErrors';

type WinRatios = Record<number, number>;
type OpponentGroup = 'current' | 'others';

@Injectable({ providedIn: 'root' })
export class ArenaSimulator {
  private readonly http = inject(HttpClient);
  private readonly sessions = inject(SessionManager);
  private readonly gameData = inject(GameDataPreferences);
  private readonly winRatios = {
    current: signal<Record<string, WinRatios>>({}),
    others: signal<Record<string, WinRatios>>({}),
  };

  private readonly player = this.sessions.select(({ ownPlayerSave, ownItems, tower, hasEternalPotion }) =>
    ownPlayerSave && ownItems
      ? new PlayerFighter(ownPlayerSave, ownItems, tower?.Underworld.Gladiator ?? 0, hasEternalPotion)
      : null,
  );

  readonly currentSimulation = this.createSimulation('current');
  readonly otherPlayersSimulation = this.createSimulation('others');

  readonly opponents = computed(() => {
    const session = this.sessions.current();
    const sessionId = this.sessions.currentId();
    const currentRatios = sessionId === null ? undefined : this.winRatios.current()[sessionId];
    const otherRatios = sessionId === null ? undefined : this.winRatios.others()[sessionId];
    const profiles = new Map((session?.arenaOpponents ?? []).map(opponent => [opponent.id, opponent]));
    const opponentIds = session?.arenaOpponentIds ?? [];
    const current = opponentIds.flatMap(id => {
      const opponent = profiles.get(id);
      if (!opponent) {
        return [];
      }
      profiles.delete(id);
      return [{ id, name: opponent.name, winRatio: currentRatios?.[id | 0] }];
    });
    return {
      current,
      others: Array.from(profiles.values(), ({ id, name }) => ({ id, name, winRatio: otherRatios?.[id | 0] })),
      showArenaPrompt: current.length === 0 || current.length < opponentIds.length,
    };
  });

  clearOtherPlayers(): void {
    const sessionId = this.sessions.currentId();
    if (sessionId === null) {
      return;
    }

    this.sessions.updateCurrent(session => {
      session.arenaOpponents = session.arenaOpponents.filter(({ id }) => session.arenaOpponentIds.includes(id));
    });
    this.winRatios.others.update(results => ({ ...results, [sessionId]: {} }));
  }

  private createSimulation(group: OpponentGroup) {
    const refresh = signal(0);
    const enemies = this.sessions.select(({ arenaOpponentIds, arenaOpponents }) => {
      const opponents = arenaOpponents.filter(({ id }) => arenaOpponentIds.includes(id) === (group === 'current'));
      return opponents;
    });
    const input = computed(() => ({
      sessionId: this.sessions.currentId(),
      Player: this.player(),
      Enemies: enemies(),
      enabled: this.gameData.simulationsEnabled(),
      refresh: refresh(),
    }));
    const changes = toObservable(input);
    const latestSimulation = toSignal(changes.pipe(
      debounceWithMaxWait(500, 5000),
      switchMap(request => {
        const { sessionId, Player, Enemies, enabled } = request;
        if (!enabled || !this.gameData.simulationsEnabled() || !sessionId || !Player || !Enemies?.length) {
          return of(null);
        }

        return this.http.post<WinRatios>(`${environment.apiUrl}/api/fightsimulation/arena`, {
          Iterations: 100000,
          WinThreshold: 100000,
          Player,
          Enemies: Object.fromEntries(Enemies.map(({ fighter }, index) => [index + 1, fighter])),
        }, { credentials: 'omit', referrerPolicy: 'no-referrer' }).pipe(
          map(response => {
            const ratios = Object.fromEntries(Enemies.flatMap(({ id }, index) =>
              Object.hasOwn(response, index + 1) ? [[id | 0, response[index + 1]]] : []));
            this.winRatios[group].update(results => ({ ...results, [sessionId]: ratios }));
            return { sessionId, status: 'success' as const };
          }),
          catchError((error: unknown) => of({
            sessionId,
            status: 'error' as const,
            message: getSimulationErrorMessage(error, 'arena fights'),
          })),
          startWith({ sessionId, status: 'loading' as const }),
          takeUntil(changes.pipe(filter(next => next !== request))),
        );
      }),
    ), { initialValue: null });

    return {
      state: computed(() => {
        const simulation = latestSimulation();
        return simulation?.sessionId === this.sessions.currentId() ? simulation : null;
      }),
      refresh: () => refresh.update(count => count + 1),
    };
  }
}
