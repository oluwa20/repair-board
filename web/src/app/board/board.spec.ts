import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Board } from './board';
import { Job, JobStatus } from './job';

describe('Board', () => {
    let fixture: ComponentFixture<Board>;
    let api: HttpTestingController;
    let page: HTMLElement;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        api = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(Board);
        page = fixture.nativeElement;
        fixture.detectChanges();
    });

    afterEach(() => api.verify());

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

    it('offers another try when the jobs do not load', async () => {
        api.expectOne('/api/jobs').flush(null, { status: 503, statusText: 'Unavailable' });
        await fixture.whenStable();
        expect(page.querySelector('[role=alert]')?.textContent).toContain("didn't load");

        page.querySelector('button')!.click();
        fixture.detectChanges();
        await answer([job('Fridge is warm', 'New')]);

        expect(page.querySelector('[role=alert]')).toBeNull();
        expect(column('New').textContent).toContain('Fridge is warm');
    });

    async function answer(jobs: Job[]) {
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
        reportedAt: new Date(Date.now() - 2.5 * 60 * 60 * 1000).toISOString(),
    };
}
