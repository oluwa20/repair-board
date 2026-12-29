using RepairBoard.Api.Technicians;

namespace RepairBoard.Api.Jobs;

/// <summary>One repair that a customer has asked for.</summary>
public sealed class Job
{
    public const int CustomerNameMaxLength = 100;
    public const int AddressMaxLength = 200;
    public const int ProblemMaxLength = 500;

    private Job()
    {
    }

    public Guid Id { get; private set; }

    public string CustomerName { get; private set; } = "";

    public string Address { get; private set; } = "";

    public string Problem { get; private set; } = "";

    public JobStatus Status { get; private set; }

    public DateTimeOffset ReportedAt { get; private set; }

    public Technician? Technician { get; private set; }

    /// <summary>When the technician marked it done. Empty until then.</summary>
    public DateTimeOffset? FinishedAt { get; private set; }

    /// <summary>Every job starts as <see cref="JobStatus.New"/>, with nobody on it yet.</summary>
    public static Job Report(string customerName, string address, string problem, DateTimeOffset reportedAt) => new()
    {
        Id = Guid.CreateVersion7(),
        CustomerName = customerName.Trim(),
        Address = address.Trim(),
        Problem = problem.Trim(),
        Status = JobStatus.New,
        ReportedAt = reportedAt,
    };

    /// <summary>
    /// Puts a technician on the job, or hands it to another one. A finished job stays with whoever finished it.
    /// </summary>
    /// <returns>False when the job is already done.</returns>
    public bool TryAssign(Technician technician)
    {
        if (Status == JobStatus.Done)
        {
            return false;
        }

        Technician = technician;
        Status = JobStatus.Assigned;
        return true;
    }

    /// <summary>
    /// Marks the job done by the technician who has it. Saying so twice, as a phone with a weak signal may,
    /// keeps the first time.
    /// </summary>
    /// <returns>False when the job isn't with this technician.</returns>
    public bool TryFinish(Guid technicianId, DateTimeOffset finishedAt)
    {
        if (Technician?.Id != technicianId)
        {
            return false;
        }

        if (Status != JobStatus.Done)
        {
            Status = JobStatus.Done;
            FinishedAt = finishedAt;
        }

        return true;
    }
}
