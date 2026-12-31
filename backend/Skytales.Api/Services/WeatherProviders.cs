using System.Globalization;
using System.Net;
using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Skytales.Api.Models;

namespace Skytales.Api.Services;

public sealed class WeatherOptions
{
    public const string SectionName = "Weather";
    public string BaseUrl { get; set; } = "https://api.met.no/weatherapi/locationforecast/2.0/compact";
    public string UserAgent { get; set; } = "Skytales/1.0 (https://github.com/abikersaddiction/skytales)";
    public int MinCacheMinutes { get; set; } = 15;
    public int StaleRetentionHours { get; set; } = 24;
}

public sealed class GeocodingOptions
{
    public const string SectionName = "Geocoding";
    public string BaseUrl { get; set; } = "https://geocoding-api.open-meteo.com/v1/search";
    public int CacheHours { get; set; } = 12;
}

public interface IWeatherProvider
{
    Task<WeatherResponse> GetWeatherAsync(double latitude, double longitude, CancellationToken cancellationToken = default);
}

public interface IGeocodingProvider
{
    Task<LocationSearchResponse> SearchAsync(string query, int limit, CancellationToken cancellationToken = default);
}

public sealed class MetNorwayWeatherProvider(
    HttpClient httpClient,
    IMemoryCache cache,
    IOptions<WeatherOptions> options,
    TimeProvider timeProvider,
    ILogger<MetNorwayWeatherProvider> logger) : IWeatherProvider
{
    private sealed record CachedWeatherEntry(
        WeatherResponse Response,
        DateTimeOffset? LastModifiedUtc);

    public async Task<WeatherResponse> GetWeatherAsync(double latitude, double longitude, CancellationToken cancellationToken = default)
    {
        var opts = options.Value;
        var now = timeProvider.GetUtcNow();

        var cacheLat = Math.Round(latitude, 2);
        var cacheLon = Math.Round(longitude, 2);
        var upstreamLat = Math.Round(latitude, 4);
        var upstreamLon = Math.Round(longitude, 4);

        var cacheKey = string.Create(CultureInfo.InvariantCulture, $"weather:{cacheLat:F2}:{cacheLon:F2}");

        if (cache.TryGetValue<CachedWeatherEntry>(cacheKey, out var cached) &&
            cached is not null &&
            cached.Response.ExpiresAtUtc > now)
        {
            return cached.Response;
        }

        var url = string.Create(
            CultureInfo.InvariantCulture,
            $"{opts.BaseUrl}?lat={upstreamLat:F4}&lon={upstreamLon:F4}");

        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.UserAgent.ParseAdd(opts.UserAgent);
        if (cached?.LastModifiedUtc is { } lastModified)
        {
            request.Headers.IfModifiedSince = lastModified;
        }

        try
        {
            using var response = await httpClient.SendAsync(request, cancellationToken);
            var minExpiry = now.AddMinutes(Math.Max(1, opts.MinCacheMinutes));
            var headerExpiry = response.Content.Headers.Expires ?? response.Headers.Date?.AddMinutes(opts.MinCacheMinutes);
            var expiresAt = headerExpiry is { } h && h > now ? h.ToUniversalTime() : minExpiry;
            if (expiresAt < minExpiry)
            {
                expiresAt = minExpiry;
            }

            if (response.StatusCode == HttpStatusCode.NotModified && cached is not null)
            {
                var refreshed = cached.Response with
                {
                    ExpiresAtUtc = expiresAt,
                    IsStale = false
                };
                var entry = new CachedWeatherEntry(refreshed, response.Content.Headers.LastModified ?? cached.LastModifiedUtc);
                SetCache(cacheKey, entry, now, opts.StaleRetentionHours);
                return refreshed;
            }

            if (!response.IsSuccessStatusCode)
            {
                if (cached is not null)
                {
                    logger.LogWarning("MET Norway returned {StatusCode}; serving stale cached forecast for {CacheKey}.", (int)response.StatusCode, cacheKey);
                    return cached.Response with { IsStale = true };
                }

                throw new WeatherUpstreamUnavailableException($"MET Norway returned status {(int)response.StatusCode}.");
            }

            var json = await response.Content.ReadAsStringAsync(cancellationToken);
            var (current, hourly) = MetNorwayMapper.ParseTimeseries(json);

            var payload = new WeatherResponse(
                Location: new WeatherLocation(cacheLat, cacheLon),
                FetchedAtUtc: now,
                ExpiresAtUtc: expiresAt,
                IsStale: false,
                Attribution: MetNorwayMapper.Attribution,
                Current: current,
                Hourly: hourly);

            var newEntry = new CachedWeatherEntry(payload, response.Content.Headers.LastModified ?? now);
            SetCache(cacheKey, newEntry, now, opts.StaleRetentionHours);
            return payload;
        }
        catch (Exception ex) when (ex is not WeatherUpstreamUnavailableException && ex is not OperationCanceledException)
        {
            if (cached is not null)
            {
                logger.LogWarning(ex, "MET Norway request failed; serving stale cached forecast for {CacheKey}.", cacheKey);
                return cached.Response with { IsStale = true };
            }

            throw new WeatherUpstreamUnavailableException("MET Norway weather service is unavailable.", ex);
        }
    }

    private void SetCache(string key, CachedWeatherEntry entry, DateTimeOffset now, int retentionHours)
    {
        var retention = now.AddHours(Math.Max(1, retentionHours));
        var absoluteExpiration = entry.Response.ExpiresAtUtc > retention ? entry.Response.ExpiresAtUtc : retention;
        cache.Set(key, entry, new MemoryCacheEntryOptions
        {
            AbsoluteExpiration = absoluteExpiration
        });
    }
}

public sealed class OpenMeteoGeocodingProvider(
    HttpClient httpClient,
    IMemoryCache cache,
    IOptions<GeocodingOptions> options,
    ILogger<OpenMeteoGeocodingProvider> logger) : IGeocodingProvider
{
    public const string Attribution = "Geocoding data by Open-Meteo.com (CC BY 4.0)";

    public async Task<LocationSearchResponse> SearchAsync(string query, int limit, CancellationToken cancellationToken = default)
    {
        var normalized = query.Trim();
        var clampedLimit = Math.Clamp(limit, 1, 10);
        var cacheKey = $"geo:{normalized.ToLowerInvariant()}:{clampedLimit}";

        if (cache.TryGetValue<LocationSearchResponse>(cacheKey, out var cached) && cached is not null)
        {
            return cached;
        }

        var opts = options.Value;
        var url = $"{opts.BaseUrl}?name={Uri.EscapeDataString(normalized)}&count={clampedLimit}&language=en&format=json";

        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.UserAgent.ParseAdd("Skytales/1.0 (https://github.com/abikersaddiction/skytales)");

        try
        {
            using var response = await httpClient.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                throw new GeocodingUpstreamUnavailableException($"Open-Meteo returned status {(int)response.StatusCode}.");
            }

            var json = await response.Content.ReadAsStringAsync(cancellationToken);
            using var doc = JsonDocument.Parse(json);
            var results = new List<LocationSearchResult>();

            if (doc.RootElement.TryGetProperty("results", out var resultsEl) && resultsEl.ValueKind == JsonValueKind.Array)
            {
                foreach (var item in resultsEl.EnumerateArray())
                {
                    var name = item.TryGetProperty("name", out var n) ? n.GetString() : null;
                    if (string.IsNullOrWhiteSpace(name))
                    {
                        continue;
                    }

                    var country = item.TryGetProperty("country", out var c) ? c.GetString() ?? string.Empty : string.Empty;
                    var admin1 = item.TryGetProperty("admin1", out var a) ? a.GetString() : null;
                    var lat = item.TryGetProperty("latitude", out var latEl) ? latEl.GetDouble() : 0.0;
                    var lon = item.TryGetProperty("longitude", out var lonEl) ? lonEl.GetDouble() : 0.0;
                    var tz = item.TryGetProperty("timezone", out var tzEl) ? tzEl.GetString() : null;

                    results.Add(new LocationSearchResult(
                        Name: name,
                        Country: country,
                        Admin1: admin1,
                        Latitude: Math.Round(lat, 4),
                        Longitude: Math.Round(lon, 4),
                        Timezone: tz));
                }
            }

            var payload = new LocationSearchResponse(results, Attribution);
            cache.Set(cacheKey, payload, TimeSpan.FromHours(Math.Max(1, opts.CacheHours)));
            return payload;
        }
        catch (Exception ex) when (ex is not GeocodingUpstreamUnavailableException && ex is not OperationCanceledException)
        {
            logger.LogWarning(ex, "Open-Meteo geocoding lookup failed for query {Query}.", normalized);
            throw new GeocodingUpstreamUnavailableException("Location search service is unavailable.", ex);
        }
    }
}
