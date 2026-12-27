namespace RepairBoard.Api.Jobs;

public sealed record AddJobRequest(string? CustomerName, string? Address, string? Problem)
{
    /// <summary>What is wrong with the request, by field. Empty when it can be saved.</summary>
    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();
        Check("customerName", CustomerName, "the customer's name", Job.CustomerNameMaxLength);
        Check("address", Address, "the address to visit", Job.AddressMaxLength);
        Check("problem", Problem, "what needs repairing", Job.ProblemMaxLength);
        return errors;

        void Check(string field, string? value, string meaning, int maxLength)
        {
            if (string.IsNullOrWhiteSpace(value))
            {
                errors[field] = [$"Enter {meaning}."];
            }
            else if (value.Trim().Length > maxLength)
            {
                errors[field] = [$"Keep {meaning} to {maxLength} characters."];
            }
        }
    }
}

public sealed record JobResponse(
    Guid Id,
    string CustomerName,
    string Address,
    string Problem,
    JobStatus Status,
    DateTimeOffset ReportedAt)
{
    public static JobResponse From(Job job) =>
        new(job.Id, job.CustomerName, job.Address, job.Problem, job.Status, job.ReportedAt);
}
