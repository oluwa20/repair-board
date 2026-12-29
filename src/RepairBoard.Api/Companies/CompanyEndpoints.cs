namespace RepairBoard.Api.Companies;

/// <param name="SampleName">The made-up company whose jobs these are, or nothing when the jobs are real.</param>
public sealed record CompanyResponse(string? SampleName);

public static class CompanyEndpoints
{
    /// <summary>Lets the page tell a visitor that the company and its customers are made up.</summary>
    public static void MapCompany(this IEndpointRouteBuilder app, bool isSample) =>
        app.MapGet("/api/company", () => TypedResults.Ok(new CompanyResponse(isSample ? SampleCompany.Name : null)));
}
