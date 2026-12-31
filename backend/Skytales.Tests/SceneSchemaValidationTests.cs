using System.Text.Json;
using System.Text.Json.Nodes;
using Json.Schema;
using Skytales.Api.Services;

namespace Skytales.Tests;

public sealed class SceneSchemaValidationTests
{
    private static string FindScenesRoot()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null)
        {
            var candidate = Path.Combine(dir.FullName, "scenes");
            if (Directory.Exists(Path.Combine(candidate, "backdrops")) &&
                Directory.Exists(Path.Combine(candidate, "schemas")))
            {
                return candidate;
            }
            dir = dir.Parent;
        }
        throw new DirectoryNotFoundException("Could not locate app/scenes directory.");
    }

    private static (JsonSchema BackdropSchema, JsonSchema ActivitySchema) LoadSchemas(string scenesRoot)
    {
        var schemasDir = Path.Combine(scenesRoot, "schemas");
        var commonText = File.ReadAllText(Path.Combine(schemasDir, "common.schema.json"));
        var backdropText = File.ReadAllText(Path.Combine(schemasDir, "backdrop.schema.json"));
        var activityText = File.ReadAllText(Path.Combine(schemasDir, "activity.schema.json"));

        var registry = new SchemaRegistry();
        var buildOpts = new BuildOptions { SchemaRegistry = registry };
        _ = JsonSchema.FromText(commonText, buildOpts);
        var backdropSchema = JsonSchema.FromText(backdropText, buildOpts);
        var activitySchema = JsonSchema.FromText(activityText, buildOpts);
        return (backdropSchema, activitySchema);
    }

    [Fact]
    public void AllBackdropsAndActivities_ValidateAgainstDraft202012Schemas_AndSecurityRules()
    {
        var scenesRoot = FindScenesRoot();
        var (backdropSchema, activitySchema) = LoadSchemas(scenesRoot);
        var evalOpts = new EvaluationOptions { OutputFormat = OutputFormat.List };

        var backdropFiles = Directory.GetFiles(Path.Combine(scenesRoot, "backdrops"), "*.json");
        var activityFiles = Directory.GetFiles(Path.Combine(scenesRoot, "activities"), "*.json");

        Assert.NotEmpty(backdropFiles);
        Assert.NotEmpty(activityFiles);

        var backdropIds = new HashSet<string>(StringComparer.Ordinal);
        var fallbackCount = new Dictionary<string, int>(StringComparer.Ordinal);

        foreach (var file in backdropFiles)
        {
            var raw = File.ReadAllText(file);
            using var jsonDoc = JsonDocument.Parse(raw);
            var result = backdropSchema.Evaluate(jsonDoc.RootElement, evalOpts);
            Assert.True(result.IsValid, $"{Path.GetFileName(file)} failed schema validation: {JsonSerializer.Serialize(result.Details?.Where(d => !d.IsValid && d.Errors is not null).Select(d => new { d.InstanceLocation, d.Errors }))}");
            var doc = JsonNode.Parse(raw)!;

            var id = doc["id"]!.GetValue<string>();
            backdropIds.Add(id);
            fallbackCount[id] = 0;

            foreach (var layer in doc["layers"]!.AsArray())
            {
                var layerId = layer!["id"]!.GetValue<string>();
                SvgSecurityValidator.Validate(layer["svg"]!.GetValue<string>(), $"{id}/{layerId}");
            }
        }

        foreach (var file in activityFiles)
        {
            var raw = File.ReadAllText(file);
            using var jsonDoc = JsonDocument.Parse(raw);
            var result = activitySchema.Evaluate(jsonDoc.RootElement, evalOpts);
            Assert.True(result.IsValid, $"{Path.GetFileName(file)} failed schema validation: {JsonSerializer.Serialize(result.Details?.Where(d => !d.IsValid && d.Errors is not null).Select(d => new { d.InstanceLocation, d.Errors }))}");
            var doc = JsonNode.Parse(raw)!;

            var id = doc["id"]!.GetValue<string>();
            var isFallback = doc["isFallback"]!.GetValue<bool>();
            foreach (var compat in doc["compatibleBackdrops"]!.AsArray())
            {
                var backdropId = compat!.GetValue<string>();
                Assert.Contains(backdropId, backdropIds);
                if (isFallback)
                {
                    fallbackCount[backdropId]++;
                }
            }

            foreach (var layer in doc["layers"]!.AsArray())
            {
                var layerId = layer!["id"]!.GetValue<string>();
                SvgSecurityValidator.Validate(layer["svg"]!.GetValue<string>(), $"{id}/{layerId}");
            }
        }

        foreach (var (backdropId, count) in fallbackCount)
        {
            Assert.True(count >= 1, $"Backdrop '{backdropId}' must have at least one fallback activity.");
        }
    }

    [Theory]
    [InlineData("<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>")]
    [InlineData("<svg xmlns=\"http://www.w3.org/2000/svg\" onload=\"alert(1)\"></svg>")]
    [InlineData("<svg xmlns=\"http://www.w3.org/2000/svg\"><image href=\"data:image/png;base64,AAAA\"/></svg>")]
    [InlineData("<svg xmlns=\"http://www.w3.org/2000/svg\"><foreignObject></foreignObject></svg>")]
    [InlineData("<svg xmlns=\"http://www.w3.org/2000/svg\"><a href=\"https://evil.example\">x</a></svg>")]
    public void SvgSecurityValidator_RejectsUnsafeMarkup(string unsafeSvg)
    {
        Assert.Throws<InvalidOperationException>(() => SvgSecurityValidator.Validate(unsafeSvg, "test"));
    }

    [Fact]
    public void SvgSecurityValidator_AllowsCleanSvgWithStandardXmlns()
    {
        const string safeSvg = "<svg viewBox=\"0 0 1920 1080\" xmlns=\"http://www.w3.org/2000/svg\"><rect width=\"100\" height=\"100\" fill=\"var(--bg-far)\" /></svg>";
        SvgSecurityValidator.Validate(safeSvg, "test");
    }
}
