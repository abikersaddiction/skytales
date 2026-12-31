using System.Net;
using System.Text;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Skytales.Api.Models;
using Skytales.Api.Services;

namespace Skytales.Tests;

public sealed class WeatherCachingTests
{
    private const string SamplePayload = """
        {
          "properties": {
            "timeseries": [
              {
                "time": "2026-12-31T15:00:00Z",
                "data": {
                  "instant": {
                    "details": {
                      "air_temperature": 4.2,
                      "cloud_area_fraction": 50.0,
                      "wind_speed": 5.8,
                      "wind_from_direction": 270.0
                    }
                  },
                  "next_1_hours": {
                    "summary": { "symbol_code": "fair_day" },
                    "details": { "precipitation_amount": 0.0 }
                  }
                }
              }
            ]
          }
        }
        """;

    private sealed class MutableTimeProvider(DateTimeOffset initial) : TimeProvider
    {
        public DateTimeOffset Current { get; set; } = initial;
        public override DateTimeOffset GetUtcNow() => Current;
    }

    private sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> responder) : HttpMessageHandler
    {
        public List<HttpRequestMessage> Requests { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(request);
            return Task.FromResult(responder(request));
        }
    }

    [Fact]
    public async Task RoundsUpstreamTo4Decimals_CachesAt2Decimals_AndSendsUserAgent()
    {
        var clock = new MutableTimeProvider(DateTimeOffset.Parse("2026-12-31T15:00:00Z"));
        var handler = new StubHandler(_ =>
        {
            var resp = new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(SamplePayload, Encoding.UTF8, "application/json")
            };
            resp.Content.Headers.Expires = clock.Current.AddMinutes(30);
            return resp;
        });

        using var http = new HttpClient(handler);
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var provider = new MetNorwayWeatherProvider(http, cache, Options.Create(new WeatherOptions()), clock, NullLogger<MetNorwayWeatherProvider>.Instance);

        var first = await provider.GetWeatherAsync(57.048812, 9.921749);
        var second = await provider.GetWeatherAsync(57.0491, 9.9221); // same 2-decimal bucket (57.05, 9.92)

        Assert.Single(handler.Requests);
        var req = handler.Requests[0];
        Assert.Contains("lat=57.0488", req.RequestUri!.Query);
        Assert.Contains("lon=9.9217", req.RequestUri.Query);
        Assert.Contains("Skytales/1.0", req.Headers.UserAgent.ToString());
        Assert.False(first.IsStale);
        Assert.Equal(first.FetchedAtUtc, second.FetchedAtUtc);
    }

    [Fact]
    public async Task AfterExpiry_SendsIfModifiedSince_Handles304_AndFallsBackToStaleOn500()
    {
        var clock = new MutableTimeProvider(DateTimeOffset.Parse("2026-12-31T15:00:00Z"));
        var step = 0;
        var handler = new StubHandler(_ =>
        {
            step++;
            if (step == 1)
            {
                var resp = new HttpResponseMessage(HttpStatusCode.OK)
                {
                    Content = new StringContent(SamplePayload, Encoding.UTF8, "application/json")
                };
                resp.Content.Headers.Expires = clock.Current.AddMinutes(15);
                resp.Content.Headers.LastModified = clock.Current;
                return resp;
            }
            if (step == 2)
            {
                var resp = new HttpResponseMessage(HttpStatusCode.NotModified);
                resp.Content = new StringContent(string.Empty);
                resp.Content.Headers.Expires = clock.Current.AddMinutes(20);
                return resp;
            }
            return new HttpResponseMessage(HttpStatusCode.InternalServerError);
        });

        using var http = new HttpClient(handler);
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var provider = new MetNorwayWeatherProvider(http, cache, Options.Create(new WeatherOptions()), clock, NullLogger<MetNorwayWeatherProvider>.Instance);

        _ = await provider.GetWeatherAsync(57.0488, 9.9217);

        clock.Current = clock.Current.AddMinutes(20);
        var refreshed = await provider.GetWeatherAsync(57.0488, 9.9217);
        Assert.NotNull(handler.Requests[1].Headers.IfModifiedSince);
        Assert.False(refreshed.IsStale);

        clock.Current = clock.Current.AddMinutes(30);
        var stale = await provider.GetWeatherAsync(57.0488, 9.9217);
        Assert.True(stale.IsStale);
        Assert.Equal(4.2, stale.Current.TemperatureC);
    }

    [Fact]
    public async Task UncachedUpstreamFailure_ThrowsUnavailableException()
    {
        var clock = new MutableTimeProvider(DateTimeOffset.Parse("2026-12-31T15:00:00Z"));
        var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.ServiceUnavailable));

        using var http = new HttpClient(handler);
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var provider = new MetNorwayWeatherProvider(http, cache, Options.Create(new WeatherOptions()), clock, NullLogger<MetNorwayWeatherProvider>.Instance);

        await Assert.ThrowsAsync<WeatherUpstreamUnavailableException>(() => provider.GetWeatherAsync(57.0488, 9.9217));
    }
}
