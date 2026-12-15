namespace SFSimulator.Core;
public interface IPetFightableFactory
{
    PetFightable CreatePetFightable(Pet pet, PetsState petsState, int gladiatorLevel);
    PetFightable CreatePetFightable(PetElementType element, int position, int level,
            int pack, int at100Level, int gladiatorLevel);
    PetFightable CreateDungeonPetFightable(PetElementType elementType, int position);
}