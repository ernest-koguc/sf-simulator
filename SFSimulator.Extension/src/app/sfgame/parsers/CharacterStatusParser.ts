import { CharacterStatus, Potion } from '../SFGameModels';
import { ByteParser } from './ByteParser';

export function parseCharacterStatus(data: number[]): CharacterStatus {
  const parser = new ByteParser(data);
  return {
    MaxBeers: parser.unsignedAt(5, 0xff),
    ThirstLeft: parser.unsignedAt(6),
    UsedBeers: parser.unsignedAt(7, 0xff),
  };
}

export function parseHasEternalPotion(data: number[]): boolean {
  // parse_active_potions ignores lists shorter than ten words. Type 16 is EternalLife.
  return data.length >= 10 && data.slice(1, 4).includes(16);
}

export function parsePotions(data: number[]): Potion[] {
  if (data.length < 10) {
    return [];
  }
  const parser = new ByteParser(data);
  return [1, 2, 3].map(index => {
    const type = parser.at(index);
    return {
      Type: type === 16 ? 6 : type === 0 ? 0 : 1 + (type - 1) % 5,
      Size: parser.unsignedAt(index + 6),
    };
  }).sort((left, right) => right.Size - left.Size);
}

export function parseActiveWheelSpins(data: (number | string)[]): number | null {
  const parser = new ByteParser(data);
  const spins = readWheelCount(parser, 2);
  return spins !== null && spins === readWheelCount(parser, 3) ? spins : null;
}

function readWheelCount(parser: ByteParser, index: number): number | null {
  if (parser.remaining <= index) {
    return null;
  }
  try {
    const count = parser.unsignedAt(index, 0xff, -1);
    return count < 0 ? null : count;
  } catch {
    return null;
  }
}

export function parseDiceGamesRemaining(data: number[]): number {
  return new ByteParser(data).unsignedAt(1, 0xff);
}

export function parseArena(data: readonly (number | string)[]) {
  const parser = new ByteParser(data);
  const opponentIds = [2, 3, 4].map(index => readArenaValue(parser, index)).filter(id => id > 0);
  return {
    fightsToday: readArenaValue(parser, 1, 0xff),
    opponentIds: [...new Set(opponentIds)],
  };
}

function readArenaValue(parser: ByteParser, index: number, max?: number): number {
  try {
    return parser.unsignedAt(index, max);
  } catch {
    return 0;
  }
}

export function parseCanAttackHydra(data: number[]): boolean {
  return new ByteParser(data).unsignedAt(3, 0xffff) > 0;
}
