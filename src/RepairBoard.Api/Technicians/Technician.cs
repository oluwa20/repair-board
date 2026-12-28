namespace RepairBoard.Api.Technicians;

/// <summary>Someone who goes out and does the repairs.</summary>
public sealed class Technician
{
    public const int NameMaxLength = 100;

    private Technician()
    {
    }

    public Guid Id { get; private set; }

    public string Name { get; private set; } = "";

    public static Technician Hire(string name) => new() { Id = Guid.CreateVersion7(), Name = name.Trim() };
}
