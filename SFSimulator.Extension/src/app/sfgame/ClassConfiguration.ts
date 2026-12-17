import { AttributeType, Class } from './SFGameModels';

export type MainAttribute = AttributeType.Strength | AttributeType.Dexterity | AttributeType.Intelligence;

type ClassConfiguration = {
  readonly mainAttribute: MainAttribute;
};

export const classConfigurations: Readonly<Record<Class, ClassConfiguration>> = {
  [Class.Warrior]: { mainAttribute: AttributeType.Strength },
  [Class.Mage]: { mainAttribute: AttributeType.Intelligence },
  [Class.Scout]: { mainAttribute: AttributeType.Dexterity },
  [Class.Assassin]: { mainAttribute: AttributeType.Dexterity },
  [Class.BattleMage]: { mainAttribute: AttributeType.Strength },
  [Class.Berserker]: { mainAttribute: AttributeType.Strength },
  [Class.DemonHunter]: { mainAttribute: AttributeType.Dexterity },
  [Class.Druid]: { mainAttribute: AttributeType.Intelligence },
  [Class.Bard]: { mainAttribute: AttributeType.Intelligence },
  [Class.Necromancer]: { mainAttribute: AttributeType.Intelligence },
  [Class.Paladin]: { mainAttribute: AttributeType.Strength },
  [Class.PlagueDoctor]: { mainAttribute: AttributeType.Dexterity },
  [Class.BloodWeaver]: { mainAttribute: AttributeType.Strength },
};
