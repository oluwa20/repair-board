using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace RepairBoard.Api.Jobs;

public static class JobEndpoints
{
    public static void MapJobs(this IEndpointRouteBuilder app)
    {
        var jobs = app.MapGroup("/api/jobs");
        jobs.MapGet("/", List);
        jobs.MapGet("/{id:guid}", Find).WithName("FindJob");
        jobs.MapPost("/", Add);
        jobs.MapPut("/{id:guid}/technician", Assign);
    }

    /// <summary>The whole board, longest waiting first.</summary>
    private static async Task<Ok<List<JobResponse>>> List(
        BoardDbContext db, CancellationToken cancellationToken, JobStatus? status = null)
    {
        var jobs = await db.Jobs.AsNoTracking()
            .Include(job => job.Technician)
            .Where(job => status == null || job.Status == status)
            .OrderBy(job => job.ReportedAt)
            .ThenBy(job => job.Id)
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(jobs.ConvertAll(JobResponse.From));
    }

    private static async Task<Results<Ok<JobResponse>, NotFound>> Find(
        Guid id, BoardDbContext db, CancellationToken cancellationToken)
    {
        var job = await db.Jobs.AsNoTracking()
            .Include(j => j.Technician)
            .SingleOrDefaultAsync(j => j.Id == id, cancellationToken);
        return job is null ? TypedResults.NotFound() : TypedResults.Ok(JobResponse.From(job));
    }

    private static async Task<Results<CreatedAtRoute<JobResponse>, ValidationProblem>> Add(
        AddJobRequest request, BoardDbContext db, TimeProvider time, CancellationToken cancellationToken)
    {
        var errors = request.Validate();
        if (errors.Count > 0)
        {
            return TypedResults.ValidationProblem(errors);
        }

        var job = Job.Report(request.CustomerName!, request.Address!, request.Problem!, time.GetUtcNow());
        db.Jobs.Add(job);
        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.CreatedAtRoute(JobResponse.From(job), "FindJob", new { id = job.Id });
    }

    /// <summary>Asking again for the technician who already has the job changes nothing.</summary>
    private static async Task<Results<Ok<JobResponse>, NotFound, ValidationProblem, ProblemHttpResult>> Assign(
        Guid id, AssignJobRequest request, BoardDbContext db, CancellationToken cancellationToken)
    {
        var job = await db.Jobs.Include(j => j.Technician).SingleOrDefaultAsync(j => j.Id == id, cancellationToken);
        if (job is null)
        {
            return TypedResults.NotFound();
        }

        var technician = await db.Technicians
            .SingleOrDefaultAsync(t => t.Id == request.TechnicianId, cancellationToken);
        if (technician is null)
        {
            return TypedResults.ValidationProblem(
                new Dictionary<string, string[]> { ["technicianId"] = ["Choose a technician from the list."] });
        }

        if (!job.TryAssign(technician))
        {
            return TypedResults.Problem("This job is already done.", statusCode: StatusCodes.Status409Conflict);
        }

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return TypedResults.Problem(
                "This job changed a moment ago. Look at it again first.", statusCode: StatusCodes.Status409Conflict);
        }

        return TypedResults.Ok(JobResponse.From(job));
    }
}
