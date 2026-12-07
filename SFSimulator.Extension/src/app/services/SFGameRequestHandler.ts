import { Injectable, inject } from '@angular/core';
import { SessionData, SessionManager } from './SessionManager';
import { SFGameRequest } from '../sfgame/SFGameModels';
import { parseDungeons } from '../sfgame/parsers/DungeonParser';
import { parseWitch } from '../sfgame/parsers/WitchParser';
import { parseTower } from '../sfgame/parsers/TowerParser';
import { parsePets } from '../sfgame/parsers/PetParser';
import { parseOwnPlayerSave } from '../sfgame/parsers/OwnPlayerSaveParser';
import { parseOtherPlayer } from '../sfgame/parsers/OtherPlayerSaveParser';
import { parseCompanionEquipment, parseEquipment } from '../sfgame/parsers/EquipmentParser';
import { parseEvents } from '../sfgame/parsers/EventParser';
import { parseDailyTaskList, parseDailyTaskRewards } from '../sfgame/parsers/DailyTasksParser';
import { parseToiletState } from '../sfgame/parsers/ToiletParser';
import { parseOwnGroupSave } from '../sfgame/parsers/OwnGroupSaveParser';
import { parsePortalProgress } from '../sfgame/parsers/PortalProgressParser';
import { parseNumberList, parseResponseList } from '../sfgame/parsers/ResponseParser';
import {
  parseActiveWheelSpins, parseArena, parseCanAttackHydra, parseCharacterStatus, parseDiceGamesRemaining,
  parseHasEternalPotion, parsePotions,
} from '../sfgame/parsers/CharacterStatusParser';

const OTHER_ARENA_PLAYERS_LIMIT = 7;

@Injectable({ providedIn: 'root' })
export class SFGameRequestHandler {
  private sessionManager = inject(SessionManager);
  private serverOffsets = new Map<string, number>();

  public async digestResponse(gameRequest: SFGameRequest) {
    const { data, server } = gameRequest;
    const receivedAt = Date.now();
    if (data['timestamp'] !== undefined) {
      const timestamp = Number(data['timestamp']);
      if (!Number.isInteger(timestamp) || timestamp <= 0) {
        throw new TypeError('Invalid server timestamp');
      }
      this.serverOffsets.set(server, timestamp * 1000 - receivedAt);
    }
    // Store the clock difference, so queued updates do not freeze server time.
    const serverTime = receivedAt + (this.serverOffsets.get(server)
      ?? -new Date(receivedAt).getTimezoneOffset() * 60_000);

    // Resolve identity before applying any response keys, regardless of key order.
    if (data['ownplayersavecharacter'] !== undefined) {
      const ownPlayerSave = parseOwnPlayerSave(parseNumberList(data['ownplayersavecharacter']));
      this.sessionManager.currentId.set(`${server}-${ownPlayerSave.ID}`);
      this.sessionManager.updateCurrent(current => {
        current.server = server;
        current.ownPlayerSave = ownPlayerSave;
      });
    }

    if (!this.sessionManager.currentId()?.startsWith(`${server}-`)) {
      return;
    }

    const update = <K extends keyof SessionData>(
      key: string, field: K, parse: (words: number[]) => SessionData[K],
    ) => {
      const value = data[key];
      if (value === undefined) {
        return;
      }
      const parsed = parse(parseNumberList(value));
      if (parsed !== null) {
        this.sessionManager.updateCurrent(current => { current[field] = parsed; });
      }
    };

    if (data['ownplayername'] !== undefined) {
      this.sessionManager.updateCurrent(current => { current.playerName = data['ownplayername']; });
    }

    if (data['events'] !== undefined) {
      const events = parseEvents(parseResponseList(data['events']));
      if (events !== null) {
        this.sessionManager.updateCurrent(current => { current.activeEvents = events; });
      }
    }

    update('owntower', 'tower', parseTower);
    update('ownplayersaveequipment', 'ownItems', parseEquipment);
    update('companionequipment', 'companionItems', words => words.length ? parseCompanionEquipment(words) : null);
    update('ownplayersavepotions', 'hasEternalPotion', parseHasEternalPotion);
    update('ownplayersavepotions', 'potions', parsePotions);
    update('characterstatus', 'characterStatus', parseCharacterStatus);
    update('dice', 'diceGamesRemaining', parseDiceGamesRemaining);
    if (data['arena'] !== undefined) {
      const { fightsToday, opponentIds } = parseArena(parseResponseList(data['arena']));
      this.sessionManager.updateCurrent(current => {
        current.arenaFightsToday = fightsToday;
        current.arenaOpponentIds = opponentIds;
        current.arenaOpponents = retainArenaOpponents(current);
      });
    }
    update('charactergroup', 'canAttackHydra', parseCanAttackHydra);
    if (data['wheelsactive'] !== undefined) {
      const wheelSpins = parseActiveWheelSpins(parseResponseList(data['wheelsactive']));
      if (wheelSpins !== null) {
        this.sessionManager.updateCurrent(current => { current.wheelSpinsToday = wheelSpins; });
      }
    }
    if (data['owngroupsave'] !== undefined) {
      const guild = parseOwnGroupSave(parseResponseList(data['owngroupsave']));
      this.sessionManager.updateCurrent(current => { current.guild = guild; });
    }
    update('portalprogress', 'portalProgress', words => parsePortalProgress(words, serverTime));

    if (data['dungeonprogresslight'] !== undefined
      || data['dungeonprogressshadow'] !== undefined
      || data['dungeonprogressclass'] !== undefined) {
      const dungeonData = {
        light: data['dungeonprogresslight'] === undefined ? undefined : parseNumberList(data['dungeonprogresslight']),
        shadow: data['dungeonprogressshadow'] === undefined ? undefined : parseNumberList(data['dungeonprogressshadow']),
        class: data['dungeonprogressclass'] === undefined ? undefined : parseNumberList(data['dungeonprogressclass'])
      };
      this.sessionManager.updateCurrent(current => {
        current.dungeons = parseDungeons(dungeonData, current.dungeons);
      });
    }

    update('witchshop', 'witch', words => parseWitch(words, this.sessionManager.current()?.witch));
    update('ownpets', 'pets', parsePets);
    update('dailytaskrewardpreview', 'dailyTasksRewards', parseDailyTaskRewards);
    update('dailytasklist', 'dailyTasks', parseDailyTaskList);
    update('toiletstate', 'toiletState', parseToiletState);

    if (data['owngroupname'] === '') {
      this.sessionManager.updateCurrent(current => {
        current.guild = null;
        current.canAttackHydra = null;
      });
    }

    const opponent = parseOtherPlayer(data);
    if (opponent && opponent.id !== this.sessionManager.current()?.ownPlayerSave?.ID) {
      this.sessionManager.updateCurrent(current => {
        current.arenaOpponents = [opponent, ...current.arenaOpponents.filter(player => player.id !== opponent.id)];
        current.arenaOpponents = retainArenaOpponents(current);
      });
    }
  }
}

function retainArenaOpponents({ arenaOpponentIds, arenaOpponents }: SessionData) {
  let otherPlayers = 0;
  return arenaOpponents.filter(({ id }) => {
    if (arenaOpponentIds.includes(id)) {
      return true;
    }
    otherPlayers++;
    return otherPlayers <= OTHER_ARENA_PLAYERS_LIMIT;
  });
}
