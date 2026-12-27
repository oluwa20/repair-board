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
}
