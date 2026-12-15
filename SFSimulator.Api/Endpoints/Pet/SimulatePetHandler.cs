using Microsoft.AspNetCore.Http.HttpResults;
using SFSimulator.Core;

namespace SFSimulator.Api;
public class SimulatePetHandler(IPetFightableFactory petFightableFactory, IDungeonSimulator dungeonSimulator)
{
    public Results<Ok<Dictionary<int, decimal>>, BadRequest<string>> HandleSimulatePetAsync(SimulatePetRequest request)
    {
        if (request.Iterations is <= 0 or > 100_000)
            return TypedResults.BadRequest("Iterations must be between 1 and 100 000");

        if (request.Position is <= 0 or > 20)
            return TypedResults.BadRequest("Position must be between 1 and 20");

        if (!Enum.IsDefined(request.Element))
            return TypedResults.BadRequest($"Element must be any of {string.Join(", ", Enum.GetNames<PetElementType>())}");

        if (request.Level is <= 0 or > 200)
            return TypedResults.BadRequest("Level must be between 1 and 200");

        if (request.Pack is < 0 or > 20)
            return TypedResults.BadRequest("Pack must be between 0 and 20");

        if (request.At100Level is < 0 or > 20)
            return TypedResults.BadRequest("At100Level must be between 0 and 20");

        if (request.GladiatorLevels.Any(l => l is < 0 or > 15))
            return TypedResults.BadRequest("Each element of GladiatorLevels must be between 0 and 15");

        if (request.GladiatorLevels.Distinct().Count() != request.GladiatorLevels.Length)
            return TypedResults.BadRequest("Each element of GladiatorLevels must be unique");

        if (request.OpponentPosition is <= 0 or > 20)
            return TypedResults.BadRequest("OpponentPosition must be between 1 and 20");

        var response = new Dictionary<int, decimal>();
        var dungeonPet = petFightableFactory.CreateDungeonPetFightable(request.Element, request.OpponentPosition);
        foreach (var gladiatorLevel in request.GladiatorLevels)
        {
            var pet = petFightableFactory.CreatePetFightable(request.Element, request.Position, request.Level,
                    request.Pack, request.At100Level, gladiatorLevel);

            var result = dungeonSimulator.SimulatePetDungeon(dungeonPet, pet, 1,
                    new (request.Iterations, request.Iterations, false));

            response[gladiatorLevel] = ((decimal)result.WonFights) / request.Iterations;
        }

        return TypedResults.Ok(response);
    }
}


public record SimulatePetRequest(int Iterations, PetElementType Element, int Position, int Level,
        int Pack, int At100Level, int[] GladiatorLevels, int OpponentPosition);
