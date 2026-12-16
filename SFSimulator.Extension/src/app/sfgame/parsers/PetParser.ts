import { petElements, type Pets } from '../SFGameModels';
import { ByteParser } from './ByteParser';

export function parsePets(data: number[]): Pets {
  const parser = new ByteParser(data);
  return {
    Habitats: petElements.map((element, index) => ({
      element,
      levels: Array.from({ length: 20 }, (_, position) => parser.unsignedAt(2 + index * 20 + position, 0xffff)),
      defeated: parser.unsignedAt(210 + index, 20, 20),
    })),
    Shadow: parser.unsignedAt(104),
    Light: parser.unsignedAt(105),
    Earth: parser.unsignedAt(106),
    Fire: parser.unsignedAt(107),
    Water: parser.unsignedAt(108),
    ShadowArenaFought: parser.at(223) === 1,
    LightArenaFought: parser.at(224) === 1,
    EarthArenaFought: parser.at(225) === 1,
    FireArenaFought: parser.at(226) === 1,
    WaterArenaFought: parser.at(227) === 1,
  };
}
