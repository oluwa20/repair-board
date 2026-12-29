using Microsoft.EntityFrameworkCore;
using RepairBoard.Api.Jobs;
using RepairBoard.Api.Technicians;

namespace RepairBoard.Api.Companies;

/// <summary>
/// A made-up repair company, so that someone opening the board for the first time sees how it is used.
/// Turned on with the setting <c>SampleCompany</c>.
/// </summary>
public static class SampleCompany
{
    public const string Name = "Bright Kettle Repairs";

    /// <summary>Fills an empty board. A board that already has a job or a technician is left alone.</summary>
    public static async Task AddTo(BoardDbContext db, DateTimeOffset now, CancellationToken cancellationToken)
    {
        if (await db.Jobs.AnyAsync(cancellationToken) || await db.Technicians.AnyAsync(cancellationToken))
        {
            return;
        }

        var amina = Technician.Hire("Amina Diallo");
        var ngozi = Technician.Hire("Ngozi Eze");
        var peter = Technician.Hire("Peter Novak");
        db.Technicians.AddRange(amina, ngozi, peter);

        db.Jobs.AddRange(
            Reported(hoursAgo: 20, "Lena Fischer", "52 Orchard Avenue", "Oven won't light"),
            Reported(hoursAgo: 3, "Samuel Reed", "7 Mill Lane, flat 2", "Washer stops before it spins"),
            Reported(hoursAgo: 0.4, "Adaeze Obi", "14 Marina Road", "Air conditioner leaks water on the floor"),
            Given(ngozi, hoursAgo: 28, "Tunde Bello", "3 Palm Close", "Fridge is warm, the freezer still works"),
            Given(ngozi, hoursAgo: 6, "Grace Miller", "88 Station Road", "Dishwasher leaves water at the bottom"),
            Given(peter, hoursAgo: 9, "Omar Haddad", "21 Harbour Street", "Water heater gives only cold water"),
            Finished(ngozi, hoursAgo: 50, finishedHoursAgo: 22, "Ivy Chen", "9 Garden Court", "Dryer makes a loud noise"),
            Finished(amina, hoursAgo: 30, finishedHoursAgo: 5, "Daniel Costa", "40 Bridge Street", "Cooker hood won't turn on"),
            Finished(peter, hoursAgo: 26, finishedHoursAgo: 2, "Ruth Adler", "16 Hill View", "Freezer door won't close"));
        await db.SaveChangesAsync(cancellationToken);

        Job Reported(double hoursAgo, string customer, string address, string problem) =>
            Job.Report(customer, address, problem, now.AddHours(-hoursAgo));

        Job Given(Technician technician, double hoursAgo, string customer, string address, string problem)
        {
            var job = Reported(hoursAgo, customer, address, problem);
            job.TryAssign(technician);
            return job;
        }

        Job Finished(
            Technician technician,
            double hoursAgo,
            double finishedHoursAgo,
            string customer,
            string address,
            string problem)
        {
            var job = Given(technician, hoursAgo, customer, address, problem);
            job.TryFinish(technician.Id, now.AddHours(-finishedHoursAgo));
            return job;
        }
    }
}
