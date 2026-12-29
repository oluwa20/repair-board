using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using RepairBoard.Api;

namespace RepairBoard.Tests;

public sealed class TechnicianJobsTests(BoardApi api) : IClassFixture<BoardApi>
{
    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    private readonly HttpClient _client = api.CreateClient();

    [Fact]
    public async Task A_technician_sees_their_own_jobs_and_nobody_elses()
    {
        var ngozi = await AddTechnician("Ngozi Eze");
        var tunde = await AddTechnician("Tunde Bello");
        var first = await AddJobFor(ngozi);
        var second = await AddJobFor(ngozi);
        await AddJobFor(tunde);
        await AddJob();

        var mine = await JobsOf(ngozi);

        Assert.Equal("Ngozi Eze", mine.GetProperty("technician").GetProperty("name").GetString());
        Assert.Equal([first, second], Ids(mine));
    }

    [Fact]
    public async Task A_technician_marks_their_job_done()
    {
        var technician = await AddTechnician("Ngozi Eze");
        var job = await AddJobFor(technician);

        var response = await Finish(technician, job);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var saved = await _client.GetFromJsonAsync<JsonElement>($"/api/jobs/{job}", Cancellation);
        Assert.Equal("Done", saved.GetProperty("status").GetString());
        Assert.True(saved.GetProperty("finishedAt").GetDateTimeOffset() >= saved.GetProperty("reportedAt").GetDateTimeOffset());
    }

    [Fact]
    public async Task Marking_a_job_done_twice_keeps_the_first_time()
    {
        var technician = await AddTechnician("Ngozi Eze");
        var job = await AddJobFor(technician);

        var first = await (await Finish(technician, job)).Content.ReadFromJsonAsync<JsonElement>(Cancellation);
        await Finish(technician, job);

        // PostgreSQL keeps microseconds, so the saved time can be a hair earlier than the first answer.
        var saved = await _client.GetFromJsonAsync<JsonElement>($"/api/jobs/{job}", Cancellation);
        Assert.Equal(
            first.GetProperty("finishedAt").GetDateTimeOffset(),
            saved.GetProperty("finishedAt").GetDateTimeOffset(),
            TimeSpan.FromMicroseconds(1));
    }

    [Fact]
    public async Task A_job_handed_to_someone_else_cannot_be_marked_done_by_the_first_technician()
    {
        var before = await AddTechnician("Before");
        var job = await AddJobFor(before);
        await Assign(job, await AddTechnician("After"));

        var response = await Finish(before, job);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var saved = await _client.GetFromJsonAsync<JsonElement>($"/api/jobs/{job}", Cancellation);
        Assert.Equal("Assigned", saved.GetProperty("status").GetString());
    }

    [Fact]
    public async Task A_job_finished_over_a_week_ago_leaves_the_technicians_list()
    {
        var technician = await AddTechnician("Ngozi Eze");
        var old = await AddJobFor(technician);
        var recent = await AddJobFor(technician);
        await Finish(technician, old);
        await Finish(technician, recent);
        await using (var scope = api.Services.CreateAsyncScope())
        {
            await scope.ServiceProvider.GetRequiredService<BoardDbContext>().Database.ExecuteSqlAsync(
                $"""UPDATE jobs SET "FinishedAt" = now() - interval '8 days' WHERE "Id" = {old}""", Cancellation);
        }

        Assert.Equal([recent], Ids(await JobsOf(technician)));
    }

    [Fact]
    public async Task A_finish_is_not_undone_by_someone_who_opened_the_job_earlier()
    {
        var technician = await AddTechnician("Ngozi Eze");
        var other = await AddTechnician("Tunde Bello");
        var id = await AddJobFor(technician);
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<BoardDbContext>();
        var openedEarlier = await db.Jobs.SingleAsync(job => job.Id == id, Cancellation);
        await Finish(technician, id);

        openedEarlier.TryAssign(await db.Technicians.SingleAsync(t => t.Id == other, Cancellation));

        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => db.SaveChangesAsync(Cancellation));
    }

    [Fact]
    public async Task An_unknown_technician_or_job_is_not_found()
    {
        var list = await _client.GetAsync($"/api/technicians/{Guid.NewGuid()}/jobs", Cancellation);
        var finish = await Finish(await AddTechnician("Ngozi Eze"), Guid.NewGuid());

        Assert.Equal(HttpStatusCode.NotFound, list.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, finish.StatusCode);
    }

    private static List<Guid> Ids(JsonElement technicianJobs) =>
        [.. technicianJobs.GetProperty("jobs").EnumerateArray().Select(job => job.GetProperty("id").GetGuid())];

    private Task<JsonElement> JobsOf(Guid technician) =>
        _client.GetFromJsonAsync<JsonElement>($"/api/technicians/{technician}/jobs", Cancellation);

    private Task<HttpResponseMessage> Finish(Guid technician, Guid job) =>
        _client.PutAsync($"/api/technicians/{technician}/jobs/{job}/done", null, Cancellation);

    private Task<HttpResponseMessage> Assign(Guid job, Guid technicianId) =>
        _client.PutAsJsonAsync($"/api/jobs/{job}/technician", new { technicianId }, Cancellation);

    private async Task<Guid> AddJobFor(Guid technician)
    {
        var job = await AddJob();
        (await Assign(job, technician)).EnsureSuccessStatusCode();
        return job;
    }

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
