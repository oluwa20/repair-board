using Microsoft.EntityFrameworkCore;
using RepairBoard.Api.Jobs;
using RepairBoard.Api.Technicians;

namespace RepairBoard.Api;

public sealed class BoardDbContext(DbContextOptions<BoardDbContext> options) : DbContext(options)
{
    public DbSet<Job> Jobs => Set<Job>();

    public DbSet<Technician> Technicians => Set<Technician>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Job>(job =>
        {
            job.ToTable("jobs");
            job.Property(j => j.CustomerName).HasMaxLength(Job.CustomerNameMaxLength);
            job.Property(j => j.Address).HasMaxLength(Job.AddressMaxLength);
            job.Property(j => j.Problem).HasMaxLength(Job.ProblemMaxLength);
            // Stored as a word, so the table can be read without the code beside it.
            job.Property(j => j.Status).HasConversion<string>().HasMaxLength(20);
            job.HasIndex(j => new { j.Status, j.ReportedAt });
            job.HasOne(j => j.Technician).WithMany().OnDelete(DeleteBehavior.Restrict);
            // PostgreSQL's own row version. Without it, the office handing a job on at the moment its technician
            // finishes it would quietly undo the finish.
            job.Property<uint>("xmin").IsRowVersion();
        });

        modelBuilder.Entity<Technician>(technician =>
        {
            technician.ToTable("technicians");
            technician.Property(t => t.Name).HasMaxLength(Technician.NameMaxLength);
        });
    }
}
