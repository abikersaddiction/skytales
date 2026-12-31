namespace Skytales.Api.Data;

public sealed class BackdropEntity
{
    public string Id { get; set; } = string.Empty;
    public string SchemaVersion { get; set; } = "2.1";
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string TagsJson { get; set; } = "[]";
    public string DefinitionJson { get; set; } = "{}";
    public DateTimeOffset UpdatedAtUtc { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class ActivityEntity
{
    public string Id { get; set; } = string.Empty;
    public string SchemaVersion { get; set; } = "2.1";
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsFallback { get; set; }
    public int Priority { get; set; }
    public string CompatibleBackdropsJson { get; set; } = "[]";
    public string DefinitionJson { get; set; } = "{}";
    public DateTimeOffset UpdatedAtUtc { get; set; } = DateTimeOffset.UtcNow;
}
