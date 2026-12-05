using Microsoft.AspNetCore.Http.HttpResults;
using SFSimulator.Core;

namespace SFSimulator.Api;
public class SimulateArenaHandler(IDungeonSimulator dungeonSimulator)
{
    private const int MaxOpponents = 10;

    public Results<Ok<Dictionary<Pid, decimal>>, BadRequest<string>> HandleSimulateDungeonAsync(SimulateArenaRequest request)
    {
        if (request.Iterations > 1_000_000)
        {
            return TypedResults.BadRequest("Iterations cannot be greater than 1 000 000.");
        }
        if (request.Enemies.Count > MaxOpponents)
        {
            return TypedResults.BadRequest($"Enemies' length cannot be greater than {MaxOpponents}.");
        }

        var player = request.Player;

        var results = new Dictionary<Pid, decimal>();
        foreach (var enemy in request.Enemies)
        {
            var simulationResult = dungeonSimulator.SimulateArenaFight(player, enemy.Value,
                new(request.Iterations, request.WinThreshold, false));

            results.Add(enemy.Key, simulationResult.WonFights / (decimal)request.Iterations);
        }

        return TypedResults.Ok(results);
    }
}
public record class SimulateArenaRequest(int Iterations, int WinThreshold, Player Player, Dictionary<Pid, Player> Enemies);