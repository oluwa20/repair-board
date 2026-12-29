using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using RepairBoard.Api;
using RepairBoard.Api.Companies;
using RepairBoard.Api.Jobs;
using RepairBoard.Api.Technicians;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<BoardDbContext>((services, options) =>
{
    var connection = services.GetRequiredService<IConfiguration>().GetConnectionString("RepairBoard")
        ?? throw new InvalidOperationException("Set the connection string 'RepairBoard'.");
    options.UseNpgsql(connection);
});
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddProblemDetails();
// A request that can't be read is the caller's mistake (400) in every environment, not a server error.
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = false);
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.MapJobs();
app.MapTechnicians();
app.MapTechnicianJobs();
var isSample = app.Configuration.GetValue<bool>("SampleCompany");
app.MapCompany(isSample);

// Locally the database is brought up to date on start. A deployed app will do this as its own step.
if (app.Environment.IsDevelopment())
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<BoardDbContext>().Database.MigrateAsync();
}

if (isSample)
{
    await using var scope = app.Services.CreateAsyncScope();
    await SampleCompany.AddTo(
        scope.ServiceProvider.GetRequiredService<BoardDbContext>(),
        scope.ServiceProvider.GetRequiredService<TimeProvider>().GetUtcNow(),
        app.Lifetime.ApplicationStopping);
}

await app.RunAsync();

public partial class Program;
