using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.Json.Serialization.Metadata;

namespace SFSimulator.Api;

[JsonConverter(typeof(PidJsonConverter))]
public record Pid(int Value);

internal sealed class PidJsonConverter : JsonConverter<Pid>
{
    public override Pid Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options) =>
        new(JsonMetadataServices.Int32Converter.Read(ref reader, typeof(int), options));

    public override void Write(Utf8JsonWriter writer, Pid value, JsonSerializerOptions options) =>
        JsonMetadataServices.Int32Converter.Write(writer, value.Value, options);

    public override Pid ReadAsPropertyName(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options) =>
        new(JsonMetadataServices.Int32Converter.ReadAsPropertyName(ref reader, typeof(int), options));

    public override void WriteAsPropertyName(Utf8JsonWriter writer, Pid value, JsonSerializerOptions options) =>
        JsonMetadataServices.Int32Converter.WriteAsPropertyName(writer, value.Value, options);
}