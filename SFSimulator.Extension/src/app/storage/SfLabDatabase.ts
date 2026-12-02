import { Injectable } from '@angular/core';
import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface WindowPosition {
  readonly x: number;
  readonly y: number;
}

export interface WindowSettings {
  position: WindowPosition | null;
  minimizedPosition: number;
  opacity: number;
  maxHeight: number;
  dungeonColumnVisibility: Record<string, boolean>;
  dungeonColumnWidths: Record<string, number>;
}

interface SfLabSchema extends DBSchema {
  settings: {
    key: 'window';
    value: WindowSettings;
  };
}

@Injectable({ providedIn: 'root' })
export class SfLabDatabase {
  private connection?: Promise<IDBPDatabase<SfLabSchema>>;

  public async open(): Promise<IDBPDatabase<SfLabSchema>> {
    if (this.connection) {
      return this.connection;
    }

    const connection = openDB<SfLabSchema>('sf-lab', 1, {
      upgrade(database, oldVersion) {
        if (oldVersion < 1) {
          database.createObjectStore('settings');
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
