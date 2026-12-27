using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using RepairBoard.Api;

namespace RepairBoard.Tests;

/// <summary>
/// The real API on a real PostgreSQL. Each test class gets a new database, which is dropped afterwards.
/// Set REPAIRBOARD_TEST_DB to use a server other than the one in docker-compose.yml.
/// </summary>
public sealed class BoardApi : WebApplicationFactory<Program>, IAsyncLifetime
{
    private readonly string _connection = new NpgsqlConnectionStringBuilder(
        Environment.GetEnvironmentVariable("REPAIRBOARD_TEST_DB")
        ?? "Host=localhost;Username=repairboard;Password=local-only")
    {
        Database = $"repairboard_test_{Guid.NewGuid():N}",
    }.ConnectionString;

    public async ValueTask InitializeAsync()
    {
        await using var scope = Services.CreateAsyncScope();
        await scope.ServiceProvider.GetRequiredService<BoardDbContext>()
            .Database.MigrateAsync(TestContext.Current.CancellationToken);
    }

    public override async ValueTask DisposeAsync()
    {
        await using (var scope = Services.CreateAsyncScope())
        {
            await scope.ServiceProvider.GetRequiredService<BoardDbContext>().Database.EnsureDeletedAsync();
        }

        await base.DisposeAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:RepairBoard", _connection);
    }
}
