using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Skytales.Api.Services;

namespace Skytales.Api.Data;

public static class SceneSeeder
{
    public static async Task SeedAsync(
        SkytalesDbContext db,
        string scenesRootPath,
        ILogger? logger = null,
        CancellationToken cancellationToken = default)
    {
        var backdropsDir = Path.Combine(scenesRootPath, "backdrops");
        var activitiesDir = Path.Combine(scenesRootPath, "activities");

        if (!Directory.Exists(backdropsDir) || !Directory.Exists(activitiesDir))
        {
            throw new DirectoryNotFoundException($"Scene directories not found under '{scenesRootPath}'.");
        }

        var loadedBackdrops = LoadBackdrops(backdropsDir);
        var loadedActivities = LoadActivities(activitiesDir);

        ValidateFallbackRule(loadedBackdrops, loadedActivities);

        var now = DateTimeOffset.UtcNow;

        foreach (var backdrop in loadedBackdrops)
        {
            var existing = await db.Backdrops.FirstOrDefaultAsync(x => x.Id == backdrop.Id, cancellationToken);
            if (existing is null)
            {
                backdrop.UpdatedAtUtc = now;
                db.Backdrops.Add(backdrop);
            }
            else
            {
                existing.SchemaVersion = backdrop.SchemaVersion;
                existing.Name = backdrop.Name;
                existing.Description = backdrop.Description;
                existing.TagsJson = backdrop.TagsJson;
                existing.DefinitionJson = backdrop.DefinitionJson;
                existing.UpdatedAtUtc = now;
            }
        }

        foreach (var activity in loadedActivities)
        {
            var existing = await db.Activities.FirstOrDefaultAsync(x => x.Id == activity.Id, cancellationToken);
            if (existing is null)
            {
                activity.UpdatedAtUtc = now;
                db.Activities.Add(activity);
            }
            else
            {
                existing.SchemaVersion = activity.SchemaVersion;
                existing.Name = activity.Name;
                existing.Description = activity.Description;
                existing.IsFallback = activity.IsFallback;
                existing.Priority = activity.Priority;
                existing.CompatibleBackdropsJson = activity.CompatibleBackdropsJson;
                existing.DefinitionJson = activity.DefinitionJson;
                existing.UpdatedAtUtc = now;
            }
        }

        // Remove records deleted from scenes directory so catalog stays strictly aligned with JSON files.
        var backdropIds = loadedBackdrops.Select(x => x.Id).ToHashSet(StringComparer.Ordinal);
        var staleBackdrops = await db.Backdrops.Where(x => !backdropIds.Contains(x.Id)).ToListAsync(cancellationToken);
        db.Backdrops.RemoveRange(staleBackdrops);

        var activityIds = loadedActivities.Select(x => x.Id).ToHashSet(StringComparer.Ordinal);
        var staleActivities = await db.Activities.Where(x => !activityIds.Contains(x.Id)).ToListAsync(cancellationToken);
        db.Activities.RemoveRange(staleActivities);

        await db.SaveChangesAsync(cancellationToken);
        logger?.LogInformation("Seeded {BackdropCount} backdrops and {ActivityCount} activities from {ScenesPath}.",
            loadedBackdrops.Count, loadedActivities.Count, scenesRootPath);
    }

    private static List<BackdropEntity> LoadBackdrops(string dir)
    {
        var list = new List<BackdropEntity>();
        foreach (var file in Directory.GetFiles(dir, "*.json").OrderBy(f => f, StringComparer.Ordinal))
        {
            var json = File.ReadAllText(file);
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;

            var schemaVersion = root.GetProperty("schemaVersion").GetString() ?? string.Empty;
            if (schemaVersion != "2.1")
            {
                throw new InvalidOperationException($"{file}: unsupported schemaVersion '{schemaVersion}'. Expected '2.1'.");
            }

            var id = root.GetProperty("id").GetString() ?? throw new InvalidOperationException($"{file}: missing id.");
            var name = root.GetProperty("name").GetString() ?? throw new InvalidOperationException($"{file}: missing name.");
            var description = root.TryGetProperty("description", out var desc) ? desc.GetString() : null;
            var tagsJson = root.TryGetProperty("tags", out var tags) ? tags.GetRawText() : "[]";

            if (root.TryGetProperty("skybox", out var skybox) &&
                skybox.TryGetProperty("mode", out var mode) &&
                mode.GetString() == "custom-svg")
            {
                var svg = skybox.GetProperty("svg").GetString() ?? string.Empty;
                SvgSecurityValidator.Validate(svg, $"backdrop:{id}/skybox");
            }

            foreach (var layer in root.GetProperty("layers").EnumerateArray())
            {
                var layerId = layer.GetProperty("id").GetString() ?? "unknown";
                var svg = layer.GetProperty("svg").GetString() ?? string.Empty;
                SvgSecurityValidator.Validate(svg, $"backdrop:{id}/layer:{layerId}");
            }

            list.Add(new BackdropEntity
            {
                Id = id,
                SchemaVersion = schemaVersion,
                Name = name,
                Description = description,
                TagsJson = tagsJson,
                DefinitionJson = json
            });
        }

        return list;
    }

    private static List<ActivityEntity> LoadActivities(string dir)
    {
        var list = new List<ActivityEntity>();
        foreach (var file in Directory.GetFiles(dir, "*.json").OrderBy(f => f, StringComparer.Ordinal))
        {
            var json = File.ReadAllText(file);
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;

            var schemaVersion = root.GetProperty("schemaVersion").GetString() ?? string.Empty;
            if (schemaVersion != "2.1")
            {
                throw new InvalidOperationException($"{file}: unsupported schemaVersion '{schemaVersion}'. Expected '2.1'.");
            }

            var id = root.GetProperty("id").GetString() ?? throw new InvalidOperationException($"{file}: missing id.");
            var name = root.GetProperty("name").GetString() ?? throw new InvalidOperationException($"{file}: missing name.");
            var description = root.TryGetProperty("description", out var desc) ? desc.GetString() : null;
            var isFallback = root.GetProperty("isFallback").GetBoolean();
            var compatibleBackdropsJson = root.GetProperty("compatibleBackdrops").GetRawText();

            var priority = 0;
            if (root.TryGetProperty("weatherMatch", out var match) &&
                match.TryGetProperty("priority", out var prioEl) &&
                prioEl.TryGetInt32(out var prioVal))
            {
                priority = prioVal;
            }

            foreach (var layer in root.GetProperty("layers").EnumerateArray())
            {
                var layerId = layer.GetProperty("id").GetString() ?? "unknown";
                var svg = layer.GetProperty("svg").GetString() ?? string.Empty;
                SvgSecurityValidator.Validate(svg, $"activity:{id}/layer:{layerId}");
            }

            list.Add(new ActivityEntity
            {
                Id = id,
                SchemaVersion = schemaVersion,
                Name = name,
                Description = description,
                IsFallback = isFallback,
                Priority = priority,
                CompatibleBackdropsJson = compatibleBackdropsJson,
                DefinitionJson = json
            });
        }

        return list;
    }

    private static void ValidateFallbackRule(
        IReadOnlyList<BackdropEntity> backdrops,
        IReadOnlyList<ActivityEntity> activities)
    {
        var backdropIds = backdrops.Select(b => b.Id).ToHashSet(StringComparer.Ordinal);
        var fallbacksByBackdrop = backdropIds.ToDictionary(id => id, _ => 0, StringComparer.Ordinal);

        foreach (var activity in activities)
        {
            var compat = JsonSerializer.Deserialize<List<string>>(activity.CompatibleBackdropsJson) ?? [];
            foreach (var backdropId in compat)
            {
                if (!backdropIds.Contains(backdropId))
                {
                    throw new InvalidOperationException($"Activity '{activity.Id}' references unknown backdrop '{backdropId}'.");
                }

                if (activity.IsFallback)
                {
                    fallbacksByBackdrop[backdropId]++;
                }
            }
        }

        foreach (var (backdropId, count) in fallbacksByBackdrop)
        {
            if (count < 1)
            {
                throw new InvalidOperationException($"Backdrop '{backdropId}' has no compatible fallback activity (isFallback: true).");
            }
        }
    }
}
