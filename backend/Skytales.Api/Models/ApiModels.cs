using System.Text.Json;

namespace Skytales.Api.Models;

public sealed record HealthResponse(string Status, string Database);

public sealed record LocationSearchResult(
    string Name,
    string Country,
    string? Admin1,
    double Latitude,
    double Longitude,
    string? Timezone);

public sealed record LocationSearchResponse(
    IReadOnlyList<LocationSearchResult> Results,
    string Attribution);

public sealed record WeatherLocation(double Latitude, double Longitude);

public sealed record WeatherPoint(
    DateTimeOffset TimestampUtc,
    double TemperatureC,
    string Condition,
    double PrecipitationIntensity,
    double CloudCover,
    double WindSpeedMs,
    double WindDirection);

public sealed record WeatherResponse(
    WeatherLocation Location,
    DateTimeOffset FetchedAtUtc,
    DateTimeOffset ExpiresAtUtc,
    bool IsStale,
    string Attribution,
    WeatherPoint Current,
    IReadOnlyList<WeatherPoint> Hourly);

public sealed record BackdropDetailResponse(
    JsonElement Backdrop,
    IReadOnlyList<JsonElement> Activities);

public sealed class WeatherUpstreamUnavailableException(string message, Exception? innerException = null)
    : Exception(message, innerException);

public sealed class GeocodingUpstreamUnavailableException(string message, Exception? innerException = null)
    : Exception(message, innerException);
