using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace RepairBoard.Tests;

public sealed class JobsApiTests(BoardApi api) : IClassFixture<BoardApi>
{
    private static CancellationToken Cancellation => TestContext.Current.CancellationToken;

    private readonly HttpClient _client = api.CreateClient();

    [Fact]
    public async Task A_reported_job_is_saved_as_new_and_can_be_opened()
    {
        var response = await Add("Adaeze Obi", "14 Marina Road", "Air conditioner leaks water");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var job = await _client.GetFromJsonAsync<JsonElement>(response.Headers.Location, Cancellation);
        Assert.Equal("Adaeze Obi", job.GetProperty("customerName").GetString());
        Assert.Equal("14 Marina Road", job.GetProperty("address").GetString());
        Assert.Equal("Air conditioner leaks water", job.GetProperty("problem").GetString());
        Assert.Equal("New", job.GetProperty("status").GetString());
    }

    [Fact]
    public async Task The_board_lists_the_longest_waiting_job_first()
    {
        await Add("First caller", "1 Long Street", "Fridge is warm");
        await Add("Second caller", "2 Long Street", "Oven won't light");

        var names = (await List("/api/jobs")).Select(job => job.GetProperty("customerName").GetString()).ToList();

        Assert.True(names.IndexOf("First caller") >= 0);
        Assert.True(names.IndexOf("First caller") < names.IndexOf("Second caller"));
    }

    [Fact]
    public async Task The_board_can_show_one_column()
    {
        await Add("Column test", "3 Long Street", "Washer won't spin");

        Assert.NotEmpty(await List("/api/jobs?status=New"));
        Assert.Empty(await List("/api/jobs?status=Done"));
    }

    [Theory]
    [InlineData("", "14 Marina Road", "Leaks", "customerName")]
    [InlineData("Adaeze Obi", "   ", "Leaks", "address")]
    [InlineData("Adaeze Obi", "14 Marina Road", null, "problem")]
    public async Task A_job_with_a_missing_detail_is_refused_and_the_field_is_named(
        string? customer, string? address, string? problem, string field)
    {
        var response = await Add(customer, address, problem);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>(Cancellation);
        Assert.Equal(field, Assert.Single(body.GetProperty("errors").EnumerateObject()).Name);
    }

    [Fact]
    public async Task A_problem_that_is_too_long_is_refused()
    {
        var response = await Add("Adaeze Obi", "14 Marina Road", new string('x', 501));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task A_column_that_does_not_exist_is_refused()
    {
        var response = await _client.GetAsync("/api/jobs?status=Lost", Cancellation);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task An_unknown_job_is_not_found()
    {
        var response = await _client.GetAsync($"/api/jobs/{Guid.NewGuid()}", Cancellation);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    private Task<HttpResponseMessage> Add(string? customerName, string? address, string? problem) =>
        _client.PostAsJsonAsync("/api/jobs", new { customerName, address, problem }, Cancellation);

    private async Task<List<JsonElement>> List(string url) =>
        await _client.GetFromJsonAsync<List<JsonElement>>(url, Cancellation) ?? [];
}
