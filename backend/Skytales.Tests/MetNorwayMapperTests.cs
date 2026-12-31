using Skytales.Api.Services;

namespace Skytales.Tests;

public sealed class MetNorwayMapperTests
{
    [Theory]
    [InlineData("heavyrainshowersandthunder_day", "storm")]
    [InlineData("snowandthunder", "storm")]
    [InlineData("heavysnow_night", "snow")]
    [InlineData("lightsnowshowers_polartwilight", "snow")]
    [InlineData("lightrain_day", "rain")]
    [InlineData("sleet", "rain")]
    [InlineData("fog", "fog")]
    [InlineData("cloudy", "cloudy")]
    [InlineData("fair_day", "partly-cloudy")]
    [InlineData("partlycloudy_night", "partly-cloudy")]
    [InlineData("clearsky_day", "clear")]
    [InlineData("clearsky_night", "clear")]
    [InlineData("unknown_code", "cloudy")]
    [InlineData(null, "cloudy")]
    public void MapSymbolCode_MatchesPriorityTable(string? input, string expected)
    {
        Assert.Equal(expected, MetNorwayMapper.MapSymbolCode(input));
    }

    [Fact]
    public void MapPrecipitationIntensity_ScalesAndClampsCorrectly()
    {
        Assert.Equal(0.0, MetNorwayMapper.MapPrecipitationIntensity(0.0));
        Assert.InRange(MetNorwayMapper.MapPrecipitationIntensity(0.5), 0.15, 0.35);
        Assert.InRange(MetNorwayMapper.MapPrecipitationIntensity(2.5), 0.35, 0.70);
        Assert.InRange(MetNorwayMapper.MapPrecipitationIntensity(6.0), 0.70, 1.0);
        Assert.Equal(1.0, MetNorwayMapper.MapPrecipitationIntensity(15.0));
    }

    [Fact]
    public void MapWindDirection_UsesNegativeSine()
    {
        Assert.Equal(0.0, MetNorwayMapper.MapWindDirection(0.0));
        Assert.Equal(-1.0, MetNorwayMapper.MapWindDirection(90.0));
        Assert.Equal(1.0, MetNorwayMapper.MapWindDirection(270.0));
    }

    [Fact]
    public void ParseTimeseries_CapsHourlyAt48()
    {
        var entries = Enumerable.Range(0, 55).Select(i => $$"""
            {
              "time": "{{DateTimeOffset.Parse("2026-12-31T12:00:00Z").AddHours(i):O}}",
              "data": {
                "instant": {
                  "details": {
                    "air_temperature": {{(5 + i * 0.1).ToString(System.Globalization.CultureInfo.InvariantCulture)}},
                    "cloud_area_fraction": 45.0,
                    "wind_speed": 4.2,
                    "wind_from_direction": 210.0
                  }
                },
                "next_1_hours": {
                  "summary": { "symbol_code": "partlycloudy_day" },
                  "details": { "precipitation_amount": 0.2 }
                }
              }
            }
            """);
        var payload = $$"""{ "properties": { "timeseries": [{{string.Join(",", entries)}}] } }""";

        var (current, hourly) = MetNorwayMapper.ParseTimeseries(payload);

        Assert.Equal("partly-cloudy", current.Condition);
        Assert.Equal(0.45, current.CloudCover);
        Assert.Equal(48, hourly.Count);
        Assert.Equal(current.TimestampUtc.AddHours(1), hourly[0].TimestampUtc);
    }
}
