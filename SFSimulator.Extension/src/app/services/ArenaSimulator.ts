import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import { PlayerFighter } from '../sfgame/Fightable';
import { debounceWithMaxWait } from '../utils/debounceWithMaxWait';
import { SessionManager } from './SessionManager';
import { getSimulationErrorMessage } from './SimulationErrors';

const OPPONENT_LIMIT = 10;
type WinRatios = Record<number, number>;

@Injectable({ providedIn: 'root' })
export class ArenaSimulator {
  private readonly http = inject(HttpClient);
  private readonly sessions = inject(SessionManager);
  private readonly refresh = signal(0);
  private readonly winRatios = signal<Record<string, WinRatios>>({});

  private readonly player = this.sessions.select(({ ownPlayerSave, ownItems, tower, hasEternalPotion }) =>
    ownPlayerSave && ownItems
      ? new PlayerFighter(ownPlayerSave, ownItems, tower?.Underworld.Gladiator ?? 0, hasEternalPotion)
      : null,
  );

  private readonly enemies = this.sessions.select(({ arenaOpponents }) =>
    Object.fromEntries(arenaOpponents.slice(0, OPPONENT_LIMIT).map(({ id, fighter }) => [id | 0, fighter])),
  );

  private readonly input = computed(() => ({
    sessionId: this.sessions.currentId(),
    Player: this.player(),
    Enemies: this.enemies(),
    refresh: this.refresh(),
  }));

  private readonly latestSimulation = toSignal(toObservable(this.input).pipe(
    debounceWithMaxWait(500, 5000),
    switchMap(({ sessionId, Player, Enemies }) => {
      if (!sessionId || !Player || !Enemies || !Object.keys(Enemies).length) {
        return of(null);
      }

      return this.http.post<WinRatios>(`${environment.apiUrl}/api/fightsimulation/arena`, {
        Iterations: 100000,
        WinThreshold: 100000,
        Player,
        Enemies,
      }).pipe(
        map(response => {
          this.winRatios.update(results => ({
            ...results,
            [sessionId]: { ...results[sessionId], ...response },
          }));
          return { sessionId, status: 'success' as const };
        }),
        catchError((error: unknown) => of({
          sessionId,
          status: 'error' as const,
          message: getSimulationErrorMessage(error, 'arena fights'),
        })),
        startWith({ sessionId, status: 'loading' as const }),
      );
    }),
  ), { initialValue: null });

  readonly simulation = computed(() => {
    const simulation = this.latestSimulation();
    return simulation?.sessionId === this.sessions.currentId() ? simulation : null;
  });

  readonly opponents = computed(() => {
    const sessionId = this.sessions.currentId();
    const ratios = sessionId === null ? undefined : this.winRatios()[sessionId];
    return this.sessions.current()?.arenaOpponents.map(({ id, name }, index) => ({
      id,
      name,
      winRatio: ratios?.[id | 0],
      stale: index >= OPPONENT_LIMIT,
    })) ?? [];
  });

  triggerSimulation(): void {
    this.refresh.update(refresh => refresh + 1);
  }
}
