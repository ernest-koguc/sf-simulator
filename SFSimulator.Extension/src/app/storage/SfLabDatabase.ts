import { Injectable } from '@angular/core';
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Keybinding } from '../shared/keybinding/keybinding';

export interface WindowPosition {
  readonly x: number;
  readonly y: number;
}

export interface WindowSettings {
  position: WindowPosition | null;
  minimizedPosition: number;
  opacity: number;
  maxHeight: number;
  windowShortcut: Keybinding | 'disabled';
  dungeonColumnVisibility: Record<string, boolean>;
  dungeonColumnWidths: Record<string, number>;
}

export type GameDataMode = 'tracker' | 'simulations';

export function isGameDataMode(value: unknown): value is GameDataMode {
  return value === 'tracker' || value === 'simulations';
}

interface SfLabSchema extends DBSchema {
  settings: {
    key: 'window';
    value: WindowSettings;
  };
  'game-data': {
    key: 'mode';
    value: GameDataMode;
  };
}

@Injectable({ providedIn: 'root' })
export class SfLabDatabase {
  private connection?: Promise<IDBPDatabase<SfLabSchema>>;

  public async open(): Promise<IDBPDatabase<SfLabSchema>> {
    if (this.connection) {
      return this.connection;
    }

    const connection = openDB<SfLabSchema>('sf-lab', 2, {
      upgrade(database, oldVersion) {
        if (oldVersion < 1) {
          database.createObjectStore('settings');
        }
        if (oldVersion < 2) {
          database.createObjectStore('game-data');
        }
      },
      blocking: async () => {
        const database = await connection;
        database.close();
        this.connection = undefined;
      },
      terminated: () => {
        this.connection = undefined;
      },
    });

    this.connection = connection;
    try {
      return await connection;
    } catch (error) {
      this.connection = undefined;
      throw error;
    }
  }
}
