import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../environments/environment';
import { petElements, type PetElement } from '../sfgame/SFGameModels';

export type PetSimulationInput = {
  position: number;
  level: number;
  pack: number;
  at100Level: number;
  opponentPosition: number;
};

@Injectable({ providedIn: 'root' })
export class PetSimulator {
  private readonly http = inject(HttpClient);

  simulate(element: PetElement, input: PetSimulationInput, gladiatorLevels: readonly number[]) {
    return this.http.post<Record<number, number>>(`${environment.apiUrl}/api/fightsimulation/pet`, {
      ...input,
      element: petElements.indexOf(element),
      gladiatorLevels,
      iterations: 100_000,
    }, { credentials: 'omit', referrerPolicy: 'no-referrer' });
  }
}
