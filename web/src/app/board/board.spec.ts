import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Board } from './board';
import { Job, JobStatus } from './job';
import { Technician } from './technician';

const NGOZI: Technician = { id: 'ngozi', name: 'Ngozi Eze' };
const TUNDE: Technician = { id: 'tunde', name: 'Tunde Bello' };

describe('Board', () => {
    let fixture: ComponentFixture<Board>;
    let api: HttpTestingController;
    let page: HTMLElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
        });
        api = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(Board);
        page = fixture.nativeElement;
        fixture.detectChanges();
    });

    afterEach(() => api.verify());

    it('says when the company is made up', async () => {
        api.expectOne('/api/company').flush({ sampleName: 'Bright Kettle Repairs' });
        await answer([]);

        expect(page.querySelector('header')?.textContent).toContain(
            'This is Bright Kettle Repairs, a made-up company.',
        );
    });

    it('calls nothing made up when the jobs are real', async () => {
        api.expectOne('/api/company').flush({ sampleName: null });
        await answer([]);

        expect(page.textContent).not.toContain('made-up');
    });

    it('puts each job in the column for its status', async () => {
        await answer([job('Fridge is warm', 'New'), job('Oven will not light', 'Assigned')]);

        expect(column('New').textContent).toContain('Fridge is warm');
        expect(column('Assigned').textContent).toContain('Oven will not light');
        expect(column('New').textContent).not.toContain('Oven will not light');
    });

    it('counts the jobs in each column', async () => {
        await answer([job('One', 'New'), job('Two', 'New'), job('Three', 'Done')]);

        const counts = ['New', 'Assigned', 'Done'].map((status) =>
            column(status).querySelector('.count')?.textContent?.trim(),
        );
        expect(counts).toEqual(['2', '0', '1']);
    });

    it('says so when a column is empty', async () => {
        await answer([]);

        expect(column('New').textContent).toContain('No customer is waiting.');
    });

    it('marks only new jobs as waiting', async () => {
        await answer([job('Fridge is warm', 'New'), job('Oven will not light', 'Done')]);

        expect(column('New').textContent).toContain('Waiting 2 hours');
        expect(column('Done').textContent).toContain('Reported 2 hours ago');
    });

    it('says when a finished job was finished', async () => {
        const finishedAt = new Date(Date.now() - 20.5 * 60 * 1000).toISOString();
        await answer([{ ...job('Oven will not light', 'Done'), finishedAt }]);

        expect(column('Done').textContent).toContain('Finished 20 minutes ago');
    });

    it('offers another try when the jobs do not load', async () => {
        api.expectOne('/api/company').flush({ sampleName: null });
        api.expectOne('/api/technicians').flush([]);
        api.expectOne('/api/jobs').flush(null, { status: 503, statusText: 'Unavailable' });
        await fixture.whenStable();
        expect(page.querySelector('[role=alert]')?.textContent).toContain("didn't load");

        page.querySelector('button')!.click();
        fixture.detectChanges();
        await answer([job('Fridge is warm', 'New')]);

        expect(page.querySelector('[role=alert]')).toBeNull();
        expect(column('New').textContent).toContain('Fridge is warm');
    });

    it('adds a job from the form and shows it as new', async () => {
        await answer([job('Fridge is warm', 'New')]);
        await press('Add a job');
        fill('problem', 'Oven will not light');
        fill('address', '52 Orchard Avenue');
        fill('customerName', 'Lena Fischer');
        await press('Add job');

        const request = api.expectOne({ method: 'POST', url: '/api/jobs' });
        expect(request.request.body).toEqual({
            problem: 'Oven will not light',
            address: '52 Orchard Avenue',
            customerName: 'Lena Fischer',
        });
        request.flush(job('Oven will not light', 'New'));
        await fixture.whenStable();

        expect(page.querySelector('app-add-job')).toBeNull();
        expect(column('New').querySelector('.count')?.textContent?.trim()).toBe('2');
        expect(column('New').textContent).toContain('Oven will not light');
        expect(page.querySelector('[role=status]')?.textContent).toContain(
            'Added to New: Oven will not light',
        );
    });

    it('closes the form without adding anything', async () => {
        await answer([]);
        await press('Add a job');
        fill('problem', 'Never mind');
        await press('Cancel');

        expect(page.querySelector('app-add-job')).toBeNull();
        api.expectNone({ method: 'POST', url: '/api/jobs' });
    });

    it('moves a job to the technician chosen for it', async () => {
        await answer([job('Fridge is warm', 'New')], [NGOZI, TUNDE]);
        choose(TUNDE.id);
        await press('Assign');
        const request = api.expectOne({
            method: 'PUT',
            url: '/api/jobs/Fridge is warm/technician',
        });
        expect(request.request.body).toEqual({ technicianId: TUNDE.id });
        request.flush({ ...job('Fridge is warm', 'Assigned'), technician: TUNDE });
        await fixture.whenStable();

        expect(column('New').textContent).toContain('No customer is waiting.');
        expect(column('Assigned').textContent).toContain('With Tunde Bello');
        expect(page.querySelector('[role=status]')?.textContent).toContain(
            'Tunde Bello now has: Fridge is warm',
        );
    });

    it('takes a new technician by name, and offers them for the next job', async () => {
        await answer([job('Fridge is warm', 'New'), job('Oven is cold', 'New')], []);
        const name = column('New').querySelector('input')!;
        name.value = ' Ngozi Eze ';
        name.dispatchEvent(new Event('input'));
        await press('Assign');
        const added = api.expectOne({ method: 'POST', url: '/api/technicians' });
        expect(added.request.body).toEqual({ name: 'Ngozi Eze' });
        added.flush(NGOZI);
        api.expectOne({ method: 'PUT', url: '/api/jobs/Fridge is warm/technician' }).flush({
            ...job('Fridge is warm', 'Assigned'),
            technician: NGOZI,
        });
        await fixture.whenStable();

        expect(column('Assigned').textContent).toContain('With Ngozi Eze');
        expect(column('New').querySelector('select')?.textContent).toContain('Ngozi Eze');
    });

    it('can hand an assigned job to someone else', async () => {
        await answer([{ ...job('Fridge is warm', 'Assigned'), technician: NGOZI }], [NGOZI, TUNDE]);
        expect(page.querySelector('select')).toBeNull();
        await press('Change');
        choose(TUNDE.id);
        await press('Assign');
        api.expectOne({ method: 'PUT', url: '/api/jobs/Fridge is warm/technician' }).flush({
            ...job('Fridge is warm', 'Assigned'),
            technician: TUNDE,
        });
        await fixture.whenStable();

        expect(column('Assigned').textContent).toContain('With Tunde Bello');
        expect(page.querySelector('select')).toBeNull();
    });

    it('asks for a choice before it assigns', async () => {
        await answer([job('Fridge is warm', 'New')], [NGOZI]);
        await press('Assign');

        expect(column('New').querySelector('[role=alert]')?.textContent).toContain(
            'Choose a technician.',
        );
    });

    it('says why when the job is already done', async () => {
        await answer([job('Fridge is warm', 'New')], [NGOZI]);
        choose(NGOZI.id);
        await press('Assign');
        api.expectOne({ method: 'PUT', url: '/api/jobs/Fridge is warm/technician' }).flush(null, {
            status: 409,
            statusText: 'Conflict',
        });
        await fixture.whenStable();

        expect(column('New').querySelector('[role=alert]')?.textContent).toContain('already done');
    });

    it('still shows the jobs when the technicians do not load', async () => {
        api.expectOne('/api/technicians').flush(null, { status: 503, statusText: 'Unavailable' });
        await answer([job('Fridge is warm', 'New')]);

        expect(column('New').textContent).toContain('Fridge is warm');
        expect(column('New').querySelector('form')).toBeNull();
        expect(page.querySelector('[role=alert]')?.textContent).toContain("can't be assigned");
    });

    function choose(technician: string) {
        const list = page.querySelector('select')!;
        list.value = technician;
        list.dispatchEvent(new Event('change'));
    }

    async function press(name: string) {
        [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === name)!.click();
        await fixture.whenStable();
    }

    function fill(field: string, value: string) {
        const input = page.querySelector<HTMLInputElement>(`#${field}`)!;
        input.value = value;
        input.dispatchEvent(new Event('input'));
    }

    async function answer(jobs: Job[], technicians: Technician[] = []) {
        api.match('/api/technicians').forEach((request) => request.flush(technicians));
        api.match('/api/company').forEach((request) => request.flush({ sampleName: null }));
        api.expectOne('/api/jobs').flush(jobs);
        await fixture.whenStable();
    }

    function column(status: string): HTMLElement {
        return page.querySelector<HTMLElement>(`section[aria-labelledby=${status}]`)!;
    }
});

function job(problem: string, status: JobStatus): Job {
    return {
        id: problem,
        customerName: 'Adaeze Obi',
        address: '14 Marina Road',
        problem,
        status,
        technician: null,
        finishedAt: null,
        reportedAt: new Date(Date.now() - 2.5 * 60 * 60 * 1000).toISOString(),
    };
}
