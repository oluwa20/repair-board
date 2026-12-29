# Repair board

[![Tests](https://github.com/oluwa20/repair-board/actions/workflows/tests.yml/badge.svg)](https://github.com/oluwa20/repair-board/actions/workflows/tests.yml)

A repair company gets calls all day: a leaking air conditioner, a fridge that is warm, a washer that won't spin. Repair board shows the office every job in one place: which ones are new, who is on each, and which are finished.

**Where it stands:** the office adds a job while the customer is on the phone and puts a technician on it. The technician sees their own jobs on a phone and marks them done. There is no sign-in yet, so technicians choose their name from a list.

## The first version

- [x] Take a repair job and list the board (ASP.NET Core, PostgreSQL)
- [x] See the board: New, Assigned, Done (Angular)
- [x] Add a job from the page
- [x] Assign a technician
- [x] The technician's page on a phone: my jobs, mark as done
- [x] Tests on every push (GitHub Actions)
- [x] A made-up company with sample jobs, so a first visit makes sense at once
- [ ] Live on Azure

After that: live updates without a refresh, sign-in for the office and technicians, a page where the customer follows their repair, visit times, photos, search, a late-job warning and a weekly summary.

## Run it

You need the .NET 10 SDK, Node 22 and Docker. Start the database and the API:

```bash
docker compose up -d
dotnet run --project src/RepairBoard.Api
```

The first start fills the empty board with Bright Kettle Repairs, a made-up company. To start with an empty board instead, set `SampleCompany` to `false` in `src/RepairBoard.Api/appsettings.Development.json`.

Then the page, in a second terminal, and open http://localhost:4200 for the office or http://localhost:4200/my-jobs for a technician:

```bash
cd web
npm install
npm start
```

The page uses this API, which you can also call yourself:

| Call | What it does |
|---|---|
| `POST /api/jobs` | Add a job. Every job starts as `New`. |
| `GET /api/jobs` | List the board, longest waiting first. Add `?status=New` for one column. |
| `GET /api/jobs/{id}` | Open one job. |
| `PUT /api/jobs/{id}/technician` | Put a technician on a job, or hand it to another one. A finished job is refused. |
| `GET /api/technicians/{id}/jobs` | One technician's jobs, with those finished in the last 7 days. |
| `PUT /api/technicians/{id}/jobs/{jobId}/done` | Mark a job done. Refused if the job is with someone else by then. |
| `GET /api/technicians` | List the technicians by name. |
| `POST /api/technicians` | Add a technician. |
| `GET /api/company` | Says whether the jobs belong to the made-up company. |

## Test it

The tests run the real API against a real PostgreSQL, the one from `docker compose up -d`.

```bash
dotnet test
```

The page has its own tests, which need no database:

```bash
cd web
npm test
```
