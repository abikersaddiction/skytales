using Microsoft.EntityFrameworkCore;

namespace Skytales.Api.Data;

public sealed class SkytalesDbContext(DbContextOptions<SkytalesDbContext> options) : DbContext(options)
{
    public DbSet<BackdropEntity> Backdrops => Set<BackdropEntity>();
    public DbSet<ActivityEntity> Activities => Set<ActivityEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<BackdropEntity>(entity =>
        {
            entity.ToTable("backdrops");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Id).HasMaxLength(100);
            entity.Property(x => x.SchemaVersion).HasMaxLength(16).IsRequired();
            entity.Property(x => x.Name).HasMaxLength(100).IsRequired();
            entity.Property(x => x.Description).HasMaxLength(500);
            entity.Property(x => x.TagsJson).IsRequired();
            entity.Property(x => x.DefinitionJson).IsRequired();
        });

        modelBuilder.Entity<ActivityEntity>(entity =>
        {
            entity.ToTable("activities");
            entity.HasKey(x => x.Id);
            entity.Property(x => x.Id).HasMaxLength(100);
            entity.Property(x => x.SchemaVersion).HasMaxLength(16).IsRequired();
            entity.Property(x => x.Name).HasMaxLength(100).IsRequired();
            entity.Property(x => x.Description).HasMaxLength(500);
            entity.Property(x => x.CompatibleBackdropsJson).IsRequired();
            entity.Property(x => x.DefinitionJson).IsRequired();
        });
    }
}
