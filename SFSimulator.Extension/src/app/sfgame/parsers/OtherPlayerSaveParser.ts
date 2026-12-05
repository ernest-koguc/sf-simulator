import { PlayerFighter, type ArenaOpponent } from '../Fightable';
import { RuneType } from '../SFGameModels';
import { ByteParser } from './ByteParser';
import { parseHasEternalPotion } from './CharacterStatusParser';
import { parseEquipment } from './EquipmentParser';
import { parseAttributes, parseCharacterClass } from './OwnPlayerSaveParser';
import { parseNumberList, parseResponseList } from './ResponseParser';

export function parseOtherPlayer(response: Readonly<Record<string, string>>): ArenaOpponent | null {
  const save = response['otherplayersavecharacter'];
  const name = response['otherplayername']?.trim();
  if (!save || !name) {
    return null;
  }

  const words = parseResponseList(save);
  const parser = new ByteParser(words);
  if (words.length < 40) {
    return null;
  }

  const id = parser.unsignedAt(1);
  const level = parser.at(3) & 0xffff;
  if (!id || !level) {
    return null;
  }

  const equipmentData = response['otherplayersaveequipment'];
  const equipment = parseEquipment(parseResponseList(equipmentData ?? ''));
  const fallbackWeapon = equipmentData === undefined ? {
    MinDmg: parser.unsignedAt(24),
    MaxDmg: parser.unsignedAt(25),
    RuneType: RuneType.None,
    RuneValue: 0,
  } : undefined;
  const gladiator = words.length > 69 ? parser.unsignedAt(69) : 0;
  const hasEternalPotion = parseHasEternalPotion(parseNumberList(response['otherplayersavepotions'] ?? ''));

  const fighter = new PlayerFighter({
    ID: id,
    Level: level,
    Class: parseCharacterClass(words),
    Armor: parser.unsignedAt(23, Number.MAX_SAFE_INTEGER),
    GuildPortal: parser.unsignedAt(26),
    PortalHealthBonus: parser.unsignedAt(28),
    ...parseAttributes(parser, 30, 35),
  }, equipment, gladiator, hasEternalPotion, fallbackWeapon);

  return { id, name, fighter };
}
