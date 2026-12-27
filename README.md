# Repair board

A repair company gets calls all day: a leaking air conditioner, a fridge that is warm, a washer that won't spin. Repair board shows the office every job in one place: which ones are new, who is on each, and which are finished.

**Where it stands:** the first piece is here, an API that takes a repair job and lists the board. The web page comes next.

## The first version

- [x] Take a repair job and list the board (ASP.NET Core, PostgreSQL)
- [ ] See the board: New, Assigned, Done (Angular)
- [ ] Add a job from the page
- [ ] Assign a technician
- [ ] The technician's page on a phone: my jobs, mark as done
- [ ] Tests on every push (GitHub Actions)
- [ ] A made-up company with sample jobs, so a first visit makes sense at once
- [ ] Live on Azure

After that: live updates without a refresh, sign-in for the office and technicians, a page where the customer follows their repair, visit times, photos, search, a late-job warning and a weekly summary.

## Run it

You need the .NET 10 SDK and Docker.

```bash
docker compose up -d
dotnet run --project src/RepairBoard.Api
```

Add a job, then read the board:

```bash
curl -X POST http://localhost:5080/api/jobs -H "Content-Type: application/json" \
  -d '{"customerName":"Adaeze Obi","address":"14 Marina Road","problem":"Air conditioner leaks water"}'

curl http://localhost:5080/api/jobs
```

| Call | What it does |
|---|---|
| `POST /api/jobs` | Add a job. Every job starts as `New`. |
| `GET /api/jobs` | List the board, longest waiting first. Add `?status=New` for one column. |
| `GET /api/jobs/{id}` | Open one job. |

## Test it

The tests run the real API against a real PostgreSQL, the one from `docker compose up -d`.

```bash
dotnet test
```
