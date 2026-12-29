import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from '../app.routes';
import { Job } from '../board/job';
import { Technician } from '../board/technician';

const NGOZI: Technician = { id: 'ngozi', name: 'Ngozi Eze' };
const TUNDE: Technician = { id: 'tunde', name: 'Tunde Bello' };
const HOUR = 60 * 60 * 1000;

describe("The technician's page", () => {
    let harness: RouterTestingHarness;
    let api: HttpTestingController;
    let page: HTMLElement;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                provideRouter(routes, withComponentInputBinding()),
            ],
        });
        api = TestBed.inject(HttpTestingController);
        harness = await RouterTestingHarness.create();
        page = harness.fixture.nativeElement;
    });

    afterEach(() => api.verify());

    it('starts with a list of names, each leading to that technician', async () => {
        await open('/my-jobs');
        api.expectOne('/api/technicians').flush([NGOZI, TUNDE]);
        await settle();
        link('Tunde Bello').click();
        await settle();
        await answer(TUNDE, [job('Fridge is warm')]);

        expect(page.querySelector('h1')?.textContent).toBe('Tunde Bello');
        expect(toDo()).toContain('Fridge is warm');
        expect(toDo()).toContain('14 Marina Road');
    });

    it('moves a job to done only after a second press', async () => {
        await openFor(NGOZI, [job('Fridge is warm'), job('Oven is cold')]);
        await press('Mark as done');
        api.expectNone({ method: 'PUT' });
        await press("Yes, it's done");
        api.expectOne({ method: 'PUT', url: done('Fridge is warm') }).flush(
            finished('Fridge is warm', 0),
        );
        await settle();

        expect(page.querySelector('.purpose')?.textContent?.trim()).toBe('1 repair to do.');
        expect(toDo()).not.toContain('Fridge is warm');
        expect(section('done')).toContain('Fridge is warm');
        expect(news()).toBe('Done: Fridge is warm');
    });

    it('leaves the job alone when it is not finished yet', async () => {
        await openFor(NGOZI, [job('Fridge is warm')]);
        await press('Mark as done');
        await press('Not yet');

        expect(toDo()).toContain('Mark as done');
        api.expectNone({ method: 'PUT' });
    });

    it('keeps the job and says so when saving fails, then can try again', async () => {
        await openFor(NGOZI, [job('Fridge is warm')]);
        await press('Mark as done');
        await press("Yes, it's done");
        api.expectOne({ method: 'PUT' }).flush(null, { status: 503, statusText: 'Unavailable' });
        await settle();
        expect(page.querySelector('[role=alert]')?.textContent).toContain("didn't save");

        await press("Yes, it's done");
        api.expectOne({ method: 'PUT' }).flush(finished('Fridge is warm', 0));
        await settle();
        expect(section('done')).toContain('Fridge is warm');
    });

    it('drops a job that the office has given to someone else', async () => {
        await openFor(NGOZI, [job('Fridge is warm')]);
        await press('Mark as done');
        await press("Yes, it's done");
        api.expectOne({ method: 'PUT' }).flush(null, { status: 409, statusText: 'Conflict' });
        await settle();

        expect(page.querySelector('.purpose')?.textContent).toContain('No repairs to do');
        expect(news()).toContain('someone else: Fridge is warm');
    });

    it('shows the newest finished job first', async () => {
        await openFor(NGOZI, [finished('Older', 5), finished('Newer', 1)]);

        expect(section('done').indexOf('Newer')).toBeLessThan(section('done').indexOf('Older'));
        expect(section('done')).toContain('Finished 1 hour ago');
    });

    it('fetches the list again when the phone comes back to the page', async () => {
        await openFor(NGOZI, []);
        document.dispatchEvent(new Event('visibilitychange'));
        await answer(NGOZI, [job('Just given to me')]);

        expect(toDo()).toContain('Just given to me');
    });

    it('keeps showing the last list when a refresh fails', async () => {
        await openFor(NGOZI, [job('Fridge is warm')]);
        document.dispatchEvent(new Event('visibilitychange'));
        TestBed.tick();
        api.expectOne(jobsOf(NGOZI)).flush(null, { status: 503, statusText: 'Unavailable' });
        await settle();

        expect(toDo()).toContain('14 Marina Road');
        expect(page.querySelector('[role=alert]')?.textContent).toContain('out of date');
    });

    it('can still finish a job after a refresh has failed', async () => {
        await openFor(NGOZI, [job('Fridge is warm')]);
        document.dispatchEvent(new Event('visibilitychange'));
        TestBed.tick();
        api.expectOne(jobsOf(NGOZI)).flush(null, { status: 503, statusText: 'Unavailable' });
        await settle();
        await press('Mark as done');
        await press("Yes, it's done");
        api.expectOne({ method: 'PUT' }).flush(finished('Fridge is warm', 0));
        await settle();

        expect(section('done')).toContain('Fridge is warm');
    });

    it('sends someone with a wrong link to the list of names', async () => {
        await open('/my-jobs/nobody');
        api.expectOne('/api/technicians/nobody/jobs').flush(null, {
            status: 404,
            statusText: 'Not Found',
        });
        await settle();

        expect(page.textContent).toContain("doesn't belong to anyone");
        expect(link('Choose your name').getAttribute('href')).toBe('/my-jobs');
    });

    async function open(url: string) {
        await harness.navigateByUrl(url);
        TestBed.tick();
    }

    async function openFor(technician: Technician, jobs: Job[]) {
        await open(`/my-jobs/${technician.id}`);
        await answer(technician, jobs);
    }

    async function answer(technician: Technician, jobs: Job[]) {
        TestBed.tick();
        api.expectOne(jobsOf(technician)).flush({ technician, jobs });
        await settle();
    }

    async function press(name: string) {
        [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === name)!.click();
        await new Promise((resolve) => setTimeout(resolve));
        TestBed.tick();
    }

    async function settle() {
        await new Promise((resolve) => setTimeout(resolve));
        TestBed.tick();
        await new Promise((resolve) => setTimeout(resolve));
        TestBed.tick();
    }

    function link(name: string): HTMLAnchorElement {
        return [...page.querySelectorAll('a')].find((a) => a.textContent?.trim() === name)!;
    }

    const jobsOf = (technician: Technician) => `/api/technicians/${technician.id}/jobs`;
    const done = (id: string) => `${jobsOf(NGOZI)}/${id}/done`;
    const section = (id: string) =>
        page.querySelector(`section[aria-labelledby=${id}]`)?.textContent ?? '';
    const toDo = () => section('to-do');
    const news = () => page.querySelector('[role=status]')?.textContent?.trim();
});

function job(problem: string): Job {
    return {
        id: problem,
        customerName: 'Adaeze Obi',
        address: '14 Marina Road',
        problem,
        status: 'Assigned',
        technician: NGOZI,
        reportedAt: new Date(Date.now() - 8 * HOUR).toISOString(),
        finishedAt: null,
    };
}

function finished(problem: string, hoursAgo: number): Job {
    const finishedAt = new Date(Date.now() - hoursAgo * HOUR - 1000).toISOString();
    return { ...job(problem), status: 'Done', finishedAt };
}
