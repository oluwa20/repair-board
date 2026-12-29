using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using RepairBoard.Api.Jobs;

namespace RepairBoard.Api.Technicians;

public sealed record TechnicianJobsResponse(TechnicianResponse Technician, List<JobResponse> Jobs);

/// <summary>What one technician sees on their phone: their own jobs and nobody else's.</summary>
public static class TechnicianJobEndpoints
{
    /// <summary>Finished jobs stay on the phone this long, so the list doesn't grow for ever.</summary>
    private static readonly TimeSpan FinishedJobsStay = TimeSpan.FromDays(7);

    public static void MapTechnicianJobs(this IEndpointRouteBuilder app)
    {
        var jobs = app.MapGroup("/api/technicians/{technicianId:guid}/jobs");
        jobs.MapGet("/", List);
        jobs.MapPut("/{jobId:guid}/done", Finish);
    }

    private static async Task<Results<Ok<TechnicianJobsResponse>, NotFound>> List(
        Guid technicianId, BoardDbContext db, TimeProvider time, CancellationToken cancellationToken)
    {
        var technician = await db.Technicians.AsNoTracking()
            .SingleOrDefaultAsync(t => t.Id == technicianId, cancellationToken);
        if (technician is null)
        {
            return TypedResults.NotFound();
        }

        var oldest = time.GetUtcNow() - FinishedJobsStay;
        var jobs = await db.Jobs.AsNoTracking()
            .Include(job => job.Technician)
            .Where(job => job.Technician!.Id == technicianId)
            .Where(job => job.Status != JobStatus.Done || job.FinishedAt > oldest)
            .OrderBy(job => job.ReportedAt)
            .ThenBy(job => job.Id)
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(
            new TechnicianJobsResponse(TechnicianResponse.From(technician), jobs.ConvertAll(JobResponse.From)));
    }

    private static async Task<Results<Ok<JobResponse>, NotFound, ProblemHttpResult>> Finish(
        Guid technicianId, Guid jobId, BoardDbContext db, TimeProvider time, CancellationToken cancellationToken)
    {
        var job = await db.Jobs.Include(j => j.Technician)
            .SingleOrDefaultAsync(j => j.Id == jobId, cancellationToken);
        if (job is null)
        {
            return TypedResults.NotFound();
        }

        if (!job.TryFinish(technicianId, time.GetUtcNow()))
        {
            return NoLongerTheirs();
        }

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            return NoLongerTheirs();
        }

        return TypedResults.Ok(JobResponse.From(job));

        static ProblemHttpResult NoLongerTheirs() => TypedResults.Problem(
            "This job is with someone else now.", statusCode: StatusCodes.Status409Conflict);
    }
}
