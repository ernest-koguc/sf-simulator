using SFSimulator.Api;
using SFSimulator.Core;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.UseSentry(options =>
{
    options.Dsn = builder.Configuration["SENTRY_DSN"] ?? options.Dsn;
    options.Environment = builder.Configuration["SENTRY_ENVIRONMENT"]
        ?? (builder.Environment.IsDevelopment() ? "development" : "production");
    options.Release = builder.Configuration["SENTRY_RELEASE"] ?? options.Release;
    options.TracesSampleRate ??= builder.Environment.IsDevelopment() ? 1.0 : 0.1;
    options.EnableLogs = true;
    options.SendDefaultPii = false;
    options.MaxRequestBodySize = Sentry.Extensibility.RequestSize.None;
});

builder.Services.ConfigureHttpJsonOptions(options =>
{
    options.SerializerOptions.TypeInfoResolverChain.Insert(0, AppJsonSerializerContext.Default);
});

foreach (var type in TypesMapper.Types)
{
    builder.Services.AddScoped(type.Interface, type.Implementation);
}

builder.Services.AddScoped<SimulateDungeonHandler>();
builder.Services.AddScoped<SimulateArenaHandler>();
builder.Services.AddScoped<SimulatePetHandler>();
builder.Services.AddOptions<RequestLoggingOptions>()
    .BindConfiguration("RequestLogging")
    .Validate(options => options.BodyLimitBytes is >= 0 and <= 1024 * 1024,
        "RequestLogging:BodyLimitBytes must be between 0 and 1048576.")
    .ValidateOnStart();
builder.Services.AddCors(o =>
{
    o.AddDefaultPolicy(p => p.AllowAnyHeader().AllowAnyOrigin().AllowAnyMethod());
});

var app = builder.Build();

app.UseMiddleware<RequestLoggingMiddleware>();

app.UseCors(b => b.AllowAnyHeader().AllowAnyOrigin().AllowAnyMethod());

// TODO: legacy endpoint - to be removed later on
app.MapGroup("api/dungeon")
    .MapPost("/simulate", (SimulateDungeonRequest request, SimulateDungeonHandler handler) =>
    {
        return handler.HandleSimulateDungeonAsync(request);
    });

var fightSimulationGroup = app.MapGroup("api/fightsimulation");

fightSimulationGroup.MapPost("/dungeon", (SimulateDungeonRequest request, SimulateDungeonHandler handler)
        => handler.HandleSimulateDungeonAsync(request));

fightSimulationGroup.MapPost("/arena", (SimulateArenaRequest request, SimulateArenaHandler handler)
        => handler.HandleSimulateArenaAsync(request));

fightSimulationGroup.MapPost("/pet", (SimulatePetRequest request, SimulatePetHandler handler)
        => handler.HandleSimulatePetAsync(request));

app.Run();

[JsonSerializable(typeof(SimulateDungeonResponse))]
[JsonSerializable(typeof(List<SimulateDungeonResponse>))]
[JsonSerializable(typeof(SimulateDungeonRequest))]
[JsonSerializable(typeof(SimulateArenaRequest))]
[JsonSerializable(typeof(Dictionary<Pid, decimal>))]
[JsonSerializable(typeof(Pid))]
[JsonSerializable(typeof(SimulatePetRequest))]
[JsonSerializable(typeof(Dictionary<int, decimal>))]
internal partial class AppJsonSerializerContext : JsonSerializerContext
{
}