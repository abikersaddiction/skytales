using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Skytales.Api.Data;
using Skytales.Api.Models;
using Skytales.Api.Services;

namespace Skytales.Api.Endpoints;

public static class SkytalesEndpoints
{
    public static IEndpointRouteBuilder MapSkytalesEndpoints(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api");

        api.MapGet("/health", async (SkytalesDbContext db, CancellationToken ct) =>
        {
            var ready = await db.Database.CanConnectAsync(ct);
            return ready
                ? Results.Ok(new HealthResponse("ok", "ready"))
                : Results.Json(new HealthResponse("error", "unavailable"), statusCode: StatusCodes.Status503ServiceUnavailable);
        });

        api.MapGet("/locations/search", async (
            string? q,
            int? limit,
            IGeocodingProvider geocoding,
            CancellationToken ct) =>
        {
            if (string.IsNullOrWhiteSpace(q) || q.Trim().Length < 2)
            {
                return Results.BadRequest(new { error = "Query parameter 'q' must be at least 2 characters." });
            }

            var resolvedLimit = Math.Clamp(limit ?? 5, 1, 10);
            try
            {
                var results = await geocoding.SearchAsync(q, resolvedLimit, ct);
                return Results.Ok(results);
            }
            catch (GeocodingUpstreamUnavailableException ex)
            {
                return Results.Json(new { error = ex.Message }, statusCode: StatusCodes.Status503ServiceUnavailable);
            }
        });

        api.MapGet("/weather", async (
            double? lat,
            double? lon,
            IWeatherProvider weather,
            CancellationToken ct) =>
        {
            if (lat is null || lon is null ||
                double.IsNaN(lat.Value) || double.IsNaN(lon.Value) ||
                lat.Value < -90.0 || lat.Value > 90.0 ||
                lon.Value < -180.0 || lon.Value > 180.0)
            {
                return Results.BadRequest(new { error = "Query parameters 'lat' (-90..90) and 'lon' (-180..180) are required." });
            }

            try
            {
                var forecast = await weather.GetWeatherAsync(lat.Value, lon.Value, ct);
                return Results.Ok(forecast);
            }
            catch (WeatherUpstreamUnavailableException ex)
            {
                return Results.Json(new { error = ex.Message }, statusCode: StatusCodes.Status503ServiceUnavailable);
            }
        });

        api.MapGet("/backdrops", async (SkytalesDbContext db, CancellationToken ct) =>
        {
            var rows = await db.Backdrops
                .OrderBy(x => x.Id)
                .Select(x => x.DefinitionJson)
                .ToListAsync(ct);

            var payload = rows.Select(ParseJsonElement).ToList();
            return Results.Ok(payload);
        });

        api.MapGet("/backdrops/{id}", async (string id, SkytalesDbContext db, CancellationToken ct) =>
        {
            var backdrop = await db.Backdrops.FirstOrDefaultAsync(x => x.Id == id, ct);
            if (backdrop is null)
            {
                return Results.NotFound(new { error = $"Backdrop '{id}' not found." });
            }

            var activities = await db.Activities
                .OrderByDescending(x => x.Priority)
                .ThenBy(x => x.Id)
                .ToListAsync(ct);

            var compatible = activities
                .Where(a => IsCompatible(a.CompatibleBackdropsJson, id))
                .Select(a => ParseJsonElement(a.DefinitionJson))
                .ToList();

            return Results.Ok(new BackdropDetailResponse(
                Backdrop: ParseJsonElement(backdrop.DefinitionJson),
                Activities: compatible));
        });

        api.MapGet("/activities", async (string? backdropId, SkytalesDbContext db, CancellationToken ct) =>
        {
            var activities = await db.Activities
                .OrderByDescending(x => x.Priority)
                .ThenBy(x => x.Id)
                .ToListAsync(ct);

            var filtered = string.IsNullOrWhiteSpace(backdropId)
                ? activities
                : activities.Where(a => IsCompatible(a.CompatibleBackdropsJson, backdropId.Trim())).ToList();

            return Results.Ok(filtered.Select(a => ParseJsonElement(a.DefinitionJson)).ToList());
        });

        return app;
    }

    private static bool IsCompatible(string compatibleBackdropsJson, string backdropId)
    {
        var list = JsonSerializer.Deserialize<List<string>>(compatibleBackdropsJson);
        return list is not null && list.Contains(backdropId, StringComparer.Ordinal);
    }

    private static JsonElement ParseJsonElement(string rawJson)
    {
        using var doc = JsonDocument.Parse(rawJson);
        return doc.RootElement.Clone();
    }
}
