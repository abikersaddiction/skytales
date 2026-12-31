using System.Text.Json;
using Skytales.Api.Models;

namespace Skytales.Api.Services;

public static class MetNorwayMapper
{
    public const string Attribution = "Weather data from MET Norway (CC BY 4.0)";
    public const int MaxHourlyPoints = 48;

    public static string MapSymbolCode(string? symbolCode)
    {
        if (string.IsNullOrWhiteSpace(symbolCode))
        {
            return "cloudy";
        }

        var normalized = symbolCode.Trim().ToLowerInvariant();
        var underscoreIndex = normalized.IndexOf('_');
        var baseCode = underscoreIndex >= 0 ? normalized[..underscoreIndex] : normalized;

        if (baseCode.Contains("thunder", StringComparison.Ordinal))
        {
            return "storm";
        }

        if (baseCode.Contains("snow", StringComparison.Ordinal))
        {
            return "snow";
        }

        if (baseCode.Contains("rain", StringComparison.Ordinal) || baseCode.Contains("sleet", StringComparison.Ordinal))
        {
            return "rain";
        }

        if (baseCode == "fog")
        {
            return "fog";
        }

        if (baseCode == "cloudy")
        {
            return "cloudy";
        }

        if (baseCode.StartsWith("fair", StringComparison.Ordinal) || baseCode.StartsWith("partlycloudy", StringComparison.Ordinal))
        {
            return "partly-cloudy";
        }

        if (baseCode.StartsWith("clearsky", StringComparison.Ordinal))
        {
            return "clear";
        }

        return "cloudy";
    }

    public static double MapPrecipitationIntensity(double precipitationMmPerHour)
    {
        if (double.IsNaN(precipitationMmPerHour) || precipitationMmPerHour <= 0.0)
        {
            return 0.0;
        }

        double raw = precipitationMmPerHour switch
        {
            <= 1.0 => 0.15 + (precipitationMmPerHour / 1.0) * 0.20,
            <= 4.0 => 0.35 + ((precipitationMmPerHour - 1.0) / 3.0) * 0.35,
            _ => 0.70 + Math.Min(1.0, (precipitationMmPerHour - 4.0) / 6.0) * 0.30
        };

        return Math.Round(Math.Clamp(raw, 0.0, 1.0), 2);
    }

    public static double MapWindDirection(double windFromDegrees)
    {
        if (double.IsNaN(windFromDegrees))
        {
            return 0.0;
        }

        var radians = windFromDegrees * Math.PI / 180.0;
        return Math.Round(Math.Clamp(-Math.Sin(radians), -1.0, 1.0), 3);
    }

    public static double MapCloudCover(double cloudAreaFraction)
    {
        if (double.IsNaN(cloudAreaFraction))
        {
            return 0.0;
        }

        return Math.Round(Math.Clamp(cloudAreaFraction / 100.0, 0.0, 1.0), 2);
    }

    public static (WeatherPoint Current, IReadOnlyList<WeatherPoint> Hourly) ParseTimeseries(string json)
    {
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;
        if (!root.TryGetProperty("properties", out var properties) ||
            !properties.TryGetProperty("timeseries", out var timeseries) ||
            timeseries.ValueKind != JsonValueKind.Array ||
            timeseries.GetArrayLength() == 0)
        {
            throw new InvalidOperationException("MET Norway payload did not contain timeseries entries.");
        }

        var points = new List<WeatherPoint>(Math.Min(timeseries.GetArrayLength(), MaxHourlyPoints + 1));
        foreach (var entry in timeseries.EnumerateArray())
        {
            if (points.Count >= MaxHourlyPoints + 1)
            {
                break;
            }

            var timestamp = entry.GetProperty("time").GetDateTimeOffset().ToUniversalTime();
            var data = entry.GetProperty("data");
            var instantDetails = data.GetProperty("instant").GetProperty("details");

            var tempC = GetDouble(instantDetails, "air_temperature");
            var cloudFraction = GetDouble(instantDetails, "cloud_area_fraction");
            var windSpeed = GetDouble(instantDetails, "wind_speed");
            var windFrom = GetDouble(instantDetails, "wind_from_direction");

            string? symbolCode = null;
            double precipAmount = 0.0;

            if (data.TryGetProperty("next_1_hours", out var next1h))
            {
                symbolCode = GetSymbolCode(next1h);
                precipAmount = GetPrecipitationAmount(next1h);
            }
            else if (data.TryGetProperty("next_6_hours", out var next6h))
            {
                symbolCode = GetSymbolCode(next6h);
                precipAmount = GetPrecipitationAmount(next6h) / 6.0;
            }

            points.Add(new WeatherPoint(
                TimestampUtc: timestamp,
                TemperatureC: Math.Round(tempC, 1),
                Condition: MapSymbolCode(symbolCode),
                PrecipitationIntensity: MapPrecipitationIntensity(precipAmount),
                CloudCover: MapCloudCover(cloudFraction),
                WindSpeedMs: Math.Round(Math.Max(0.0, windSpeed), 1),
                WindDirection: MapWindDirection(windFrom)));
        }

        if (points.Count == 0)
        {
            throw new InvalidOperationException("MET Norway timeseries was empty.");
        }

        var current = points[0];
        var hourly = points.Skip(1).Take(MaxHourlyPoints).ToList();
        return (current, hourly);
    }

    private static double GetDouble(JsonElement element, string propertyName)
        => element.TryGetProperty(propertyName, out var prop) && prop.TryGetDouble(out var val) ? val : 0.0;

    private static string? GetSymbolCode(JsonElement period)
        => period.TryGetProperty("summary", out var summary) &&
           summary.TryGetProperty("symbol_code", out var symbol)
            ? symbol.GetString()
            : null;

    private static double GetPrecipitationAmount(JsonElement period)
        => period.TryGetProperty("details", out var details) &&
           details.TryGetProperty("precipitation_amount", out var precip) &&
           precip.TryGetDouble(out var value)
            ? value
            : 0.0;
}
