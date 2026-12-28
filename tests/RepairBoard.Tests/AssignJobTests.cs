using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using RepairBoard.Api;

namespace RepairBoard.Tests;

public sealed class AssignJobTests(BoardApi api) : IClassFixture<BoardApi>
{
    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    private readonly HttpClient _client = api.CreateClient();

    [Fact]
    public async Task A_new_job_moves_to_assigned_with_its_technician()
    {
        var job = await AddJob();
        var technician = await AddTechnician("Ngozi Eze");

        var response = await Assign(job, technician);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var saved = await _client.GetFromJsonAsync<JsonElement>($"/api/jobs/{job}", Cancellation);
        Assert.Equal("Assigned", saved.GetProperty("status").GetString());
        Assert.Equal("Ngozi Eze", saved.GetProperty("technician").GetProperty("name").GetString());
    }

    [Fact]
    public async Task An_assigned_job_can_be_handed_to_someone_else()
    {
        var job = await AddJob();
        await Assign(job, await AddTechnician("First"));

        var response = await Assign(job, await AddTechnician("Second"));

        var body = await response.Content.ReadFromJsonAsync<JsonElement>(Cancellation);
        Assert.Equal("Second", body.GetProperty("technician").GetProperty("name").GetString());
        Assert.Equal("Assigned", body.GetProperty("status").GetString());
    }

    [Fact]
    public async Task A_finished_job_keeps_its_technician()
    {
        var job = await AddJob();
        await Assign(job, await AddTechnician("Finisher"));
        await using (var scope = api.Services.CreateAsyncScope())
        {
            await scope.ServiceProvider.GetRequiredService<BoardDbContext>().Database
                .ExecuteSqlAsync($"""UPDATE jobs SET "Status" = 'Done' WHERE "Id" = {job}""", Cancellation);
        }

        var response = await Assign(job, await AddTechnician("Too late"));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var saved = await _client.GetFromJsonAsync<JsonElement>($"/api/jobs/{job}", Cancellation);
        Assert.Equal("Finisher", saved.GetProperty("technician").GetProperty("name").GetString());
    }

    [Fact]
    public async Task A_technician_who_is_not_on_the_list_is_refused()
    {
        var response = await Assign(await AddJob(), Guid.NewGuid());

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task An_unknown_job_is_not_found()
    {
        var response = await Assign(Guid.NewGuid(), await AddTechnician("Ready"));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Technicians_are_listed_by_name()
    {
        await AddTechnician("Zainab Yusuf");
        await AddTechnician("Amara Cole");

        var technicians = await _client.GetFromJsonAsync<List<JsonElement>>("/api/technicians", Cancellation);

        var names = technicians!.Select(technician => technician.GetProperty("name").GetString()).ToList();
        Assert.True(names.IndexOf("Amara Cole") >= 0);
        Assert.True(names.IndexOf("Amara Cole") < names.IndexOf("Zainab Yusuf"));
    }

    [Fact]
    public async Task A_technician_needs_a_name()
    {
        var response = await _client.PostAsJsonAsync("/api/technicians", new { name = " " }, Cancellation);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private Task<HttpResponseMessage> Assign(Guid job, Guid technicianId) =>
        _client.PutAsJsonAsync($"/api/jobs/{job}/technician", new { technicianId }, Cancellation);

    private Task<Guid> AddJob() =>
        Add("/api/jobs", new { customerName = "Adaeze Obi", address = "14 Marina Road", problem = "Leaks water" });

    private Task<Guid> AddTechnician(string name) => Add("/api/technicians", new { name });

    private async Task<Guid> Add(string url, object body)
    {
        var response = await _client.PostAsJsonAsync(url, body, Cancellation);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<JsonElement>(Cancellation)).GetProperty("id").GetGuid();
    }
}
