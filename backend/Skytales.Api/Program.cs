using Microsoft.EntityFrameworkCore;
using Skytales.Api.Data;
using Skytales.Api.Endpoints;
using Skytales.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<WeatherOptions>(builder.Configuration.GetSection(WeatherOptions.SectionName));
builder.Services.Configure<GeocodingOptions>(builder.Configuration.GetSection(GeocodingOptions.SectionName));

builder.Services.AddMemoryCache();
builder.Services.AddSingleton(TimeProvider.System);

var connectionString = builder.Configuration.GetConnectionString("Default") ?? "Data Source=skytales.db";
builder.Services.AddDbContext<SkytalesDbContext>(options => options.UseSqlite(connectionString));

builder.Services.AddHttpClient<IWeatherProvider, MetNorwayWeatherProvider>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(10);
});

builder.Services.AddHttpClient<IGeocodingProvider, OpenMeteoGeocodingProvider>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(8);
});

var app = builder.Build();

await InitializeDatabaseAsync(app);

app.MapSkytalesEndpoints();

app.Run();

static async Task InitializeDatabaseAsync(WebApplication app)
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<SkytalesDbContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("Startup");

    // Ensure SQLite parent directory exists if configured with an absolute or nested path.
    var conn = db.Database.GetDbConnection();
    var dataSource = conn.DataSource;
    if (!string.IsNullOrWhiteSpace(dataSource) && dataSource != ":memory:")
    {
        var fullDbPath = Path.GetFullPath(dataSource);
        var parentDir = Path.GetDirectoryName(fullDbPath);
        if (!string.IsNullOrEmpty(parentDir))
        {
            Directory.CreateDirectory(parentDir);
        }
    }

    await db.Database.MigrateAsync();

    // Enable WAL mode for safe concurrent reads and low SD card write amplification.
    await db.Database.ExecuteSqlRawAsync("PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000;");

    var configuredScenesPath = app.Configuration["Scenes:Path"] ?? "../../scenes";
    var scenesPath = Path.IsPathRooted(configuredScenesPath)
        ? configuredScenesPath
        : Path.GetFullPath(Path.Combine(app.Environment.ContentRootPath, configuredScenesPath));

    await SceneSeeder.SeedAsync(db, scenesPath, logger);
}

public partial class Program;
