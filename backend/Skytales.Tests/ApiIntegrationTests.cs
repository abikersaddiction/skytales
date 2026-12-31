using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Skytales.Api.Models;
using Skytales.Api.Services;

namespace Skytales.Tests;

public sealed class ApiIntegrationTests : IClassFixture<ApiIntegrationTests.SkytalesFactory>
{
    public sealed class SkytalesFactory : WebApplicationFactory<Program>
    {
        private readonly string _dbPath = Path.Combine(Path.GetTempPath(), $"skytales-test-{Guid.NewGuid():N}.db");

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            var scenesPath = FindScenesRoot();
            builder.ConfigureAppConfiguration((_, config) =>
            {
                config.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["ConnectionStrings:Default"] = $"Data Source={_dbPath}",
                    ["Scenes:Path"] = scenesPath
                });
            });

            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IWeatherProvider>();
                services.AddSingleton<IWeatherProvider, FakeWeatherProvider>();
                services.RemoveAll<IGeocodingProvider>();
                services.AddSingleton<IGeocodingProvider, FakeGeocodingProvider>();
            });
        }

        private static string FindScenesRoot()
        {
            var dir = new DirectoryInfo(AppContext.BaseDirectory);
            while (dir is not null)
            {
                var candidate = Path.Combine(dir.FullName, "scenes");
                if (Directory.Exists(Path.Combine(candidate, "backdrops")))
                {
                    return candidate;
                }
                dir = dir.Parent;
            }
            throw new DirectoryNotFoundException("Could not locate app/scenes.");
        }

        protected override void Dispose(bool disposing)
        {
            base.Dispose(disposing);
            try { if (File.Exists(_dbPath)) File.Delete(_dbPath); } catch { }
            try { if (File.Exists(_dbPath + "-wal")) File.Delete(_dbPath + "-wal"); } catch { }
            try { if (File.Exists(_dbPath + "-shm")) File.Delete(_dbPath + "-shm"); } catch { }
        }
    }

    private sealed class FakeWeatherProvider : IWeatherProvider
    {
        public Task<WeatherResponse> GetWeatherAsync(double latitude, double longitude, CancellationToken cancellationToken = default)
        {
            var now = DateTimeOffset.UtcNow;
            var current = new WeatherPoint(now, 14.0, "partly-cloudy", 0.0, 0.35, 3.2, 0.4);
            return Task.FromResult(new WeatherResponse(
                new WeatherLocation(Math.Round(latitude, 2), Math.Round(longitude, 2)),
                now,
                now.AddMinutes(30),
                false,
                MetNorwayMapper.Attribution,
                current,
                [current with { TimestampUtc = now.AddHours(1) }]));
        }
    }

    private sealed class FakeGeocodingProvider : IGeocodingProvider
    {
        public Task<LocationSearchResponse> SearchAsync(string query, int limit, CancellationToken cancellationToken = default)
            => Task.FromResult(new LocationSearchResponse(
                [new LocationSearchResult("Aalborg", "Denmark", "North Denmark Region", 57.0488, 9.9217, "Europe/Copenhagen")],
                OpenMeteoGeocodingProvider.Attribution));
    }

    private readonly HttpClient _client;

    public ApiIntegrationTests(SkytalesFactory factory)
    {
        _client = factory.CreateClient();
    }

    [Fact]
    public async Task AllEndpoints_FollowApiContract()
    {
        var health = await _client.GetFromJsonAsync<HealthResponse>("/api/health");
        Assert.Equal("ok", health?.Status);
        Assert.Equal("ready", health?.Database);

        var badSearch = await _client.GetAsync("/api/locations/search?q=a");
        Assert.Equal(HttpStatusCode.BadRequest, badSearch.StatusCode);

        var search = await _client.GetFromJsonAsync<LocationSearchResponse>("/api/locations/search?q=Aalborg&limit=5");
        Assert.Single(search!.Results);
        Assert.Equal("Aalborg", search.Results[0].Name);

        var badWeather = await _client.GetAsync("/api/weather?lat=120&lon=9.92");
        Assert.Equal(HttpStatusCode.BadRequest, badWeather.StatusCode);

        var weather = await _client.GetFromJsonAsync<WeatherResponse>("/api/weather?lat=57.0488&lon=9.9217");
        Assert.Equal(57.05, weather!.Location.Latitude);
        Assert.False(weather.IsStale);

        var backdrops = await _client.GetFromJsonAsync<List<System.Text.Json.JsonElement>>("/api/backdrops");
        Assert.Contains(backdrops!, b => b.GetProperty("id").GetString() == "city-rooftops");

        var missing = await _client.GetAsync("/api/backdrops/does-not-exist");
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);

        var detail = await _client.GetFromJsonAsync<BackdropDetailResponse>("/api/backdrops/city-rooftops");
        Assert.Equal("city-rooftops", detail!.Backdrop.GetProperty("id").GetString());
        Assert.Contains(detail.Activities, a => a.GetProperty("isFallback").GetBoolean());

        var activities = await _client.GetFromJsonAsync<List<System.Text.Json.JsonElement>>("/api/activities?backdropId=city-rooftops");
        Assert.NotEmpty(activities!);
    }
}
