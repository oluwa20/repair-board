using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using RepairBoard.Api;
using RepairBoard.Api.Companies;

namespace RepairBoard.Tests;

public sealed class SampleCompanyTests(BoardApi api) : IClassFixture<BoardApi>
{
    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    private readonly HttpClient _client = api.CreateClient();

    [Fact]
    public async Task It_fills_an_empty_board_once()
    {
        await AddSampleCompany();
        await AddSampleCompany();

        var jobs = await _client.GetFromJsonAsync<List<JsonElement>>("/api/jobs", Cancellation);
        var columns = jobs!.CountBy(job => job.GetProperty("status").GetString()!).ToDictionary();
        Assert.Equal(new Dictionary<string, int> { ["New"] = 3, ["Assigned"] = 3, ["Done"] = 3 }, columns);
    }

    [Fact]
    public async Task A_board_with_real_jobs_does_not_claim_to_be_a_sample()
    {
        var company = await _client.GetFromJsonAsync<JsonElement>("/api/company", Cancellation);

        Assert.Equal(JsonValueKind.Null, company.GetProperty("sampleName").ValueKind);
    }

    private async Task AddSampleCompany()
    {
        await using var scope = api.Services.CreateAsyncScope();
        await SampleCompany.AddTo(
            scope.ServiceProvider.GetRequiredService<BoardDbContext>(), TimeProvider.System.GetUtcNow(), Cancellation);
    }
}
