using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace RepairBoard.Api.Technicians;

public sealed record AddTechnicianRequest(string? Name);

public sealed record TechnicianResponse(Guid Id, string Name)
{
    public static TechnicianResponse From(Technician technician) => new(technician.Id, technician.Name);
}

public static class TechnicianEndpoints
{
    public static void MapTechnicians(this IEndpointRouteBuilder app)
    {
        var technicians = app.MapGroup("/api/technicians");
        technicians.MapGet("/", List);
        technicians.MapPost("/", Add);
    }

    private static async Task<Ok<List<TechnicianResponse>>> List(
        BoardDbContext db, CancellationToken cancellationToken)
    {
        var technicians = await db.Technicians.AsNoTracking()
            .OrderBy(technician => technician.Name)
            .ThenBy(technician => technician.Id)
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(technicians.ConvertAll(TechnicianResponse.From));
    }

    private static async Task<Results<Created<TechnicianResponse>, ValidationProblem>> Add(
        AddTechnicianRequest request, BoardDbContext db, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return Refuse("Enter the technician's name.");
        }

        if (request.Name.Trim().Length > Technician.NameMaxLength)
        {
            return Refuse($"Keep the technician's name to {Technician.NameMaxLength} characters.");
        }

        var technician = Technician.Hire(request.Name);
        db.Technicians.Add(technician);
        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.Created((string?)null, TechnicianResponse.From(technician));

        static ValidationProblem Refuse(string reason) =>
            TypedResults.ValidationProblem(new Dictionary<string, string[]> { ["name"] = [reason] });
    }
}
