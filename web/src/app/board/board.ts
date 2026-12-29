import { httpResource } from '@angular/common/http';
import {
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    afterNextRender,
    computed,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AddJob } from '../add-job/add-job';
import { Job, JobStatus } from './job';
import { JobCard } from './job-card';
import { Technician } from './technician';

interface Column {
    status: JobStatus;
    meaning: string;
    whenEmpty: string;
}

const COLUMNS: Column[] = [
    { status: 'New', meaning: 'Nobody is on these yet', whenEmpty: 'No customer is waiting.' },
    {
        status: 'Assigned',
        meaning: 'A technician has these',
        whenEmpty: 'No technician is on a job.',
    },
    { status: 'Done', meaning: 'Repaired and finished', whenEmpty: 'No finished jobs yet.' },
];

/** The office's view: every job, in the column that says where it stands. */
@Component({
    selector: 'app-board',
    imports: [AddJob, JobCard, RouterLink],
    templateUrl: './board.html',
    styleUrl: './board.css',
})
export class Board {
    protected readonly jobs = httpResource<Job[]>(() => '/api/jobs');
    protected readonly technicians = httpResource<Technician[]>(() => '/api/technicians');
    /** Undefined until the list has loaded: nobody can be assigned before that. */
    protected readonly team = computed(() =>
        this.technicians.hasValue() ? this.technicians.value() : undefined,
    );
    private readonly company = httpResource<{ sampleName: string | null }>(() => '/api/company');
    /** Set when the jobs belong to the made-up company. The board works the same if this doesn't load. */
    protected readonly sampleName = computed(() =>
        this.company.hasValue() ? this.company.value().sampleName : null,
    );
    protected readonly now = signal(new Date());
    protected readonly adding = signal(false);
    /** What just changed, said once for people who can't see the card move. */
    protected readonly news = signal('');

    private readonly injector = inject(Injector);
    private readonly addButton = viewChild<ElementRef<HTMLElement>>('addButton');

    protected readonly columns = computed(() => {
        const jobs = this.jobs.hasValue() ? this.jobs.value() : [];
        return COLUMNS.map((column) => ({
            ...column,
            jobs: jobs.filter((job) => job.status === column.status),
        }));
    });

    constructor() {
        // Keeps "Waiting 5 minutes" true on a page that stays open all day.
        const clock = setInterval(() => this.now.set(new Date()), 60_000);
        inject(DestroyRef).onDestroy(() => clearInterval(clock));
    }

    protected open(): void {
        this.news.set('');
        this.adding.set(true);
    }

    protected close(): void {
        this.adding.set(false);
        // Puts a keyboard user back where they were.
        afterNextRender(() => this.addButton()?.nativeElement.focus(), { injector: this.injector });
    }

    protected add(job: Job): void {
        this.now.set(new Date());
        // The list runs from the longest waiting to the newest, so a new job goes last.
        this.jobs.update((jobs) => [...(jobs ?? []), job]);
        this.news.set(`Added to New: ${job.problem}`);
        this.close();
    }

    protected assign(job: Job): void {
        this.jobs.update((jobs) => jobs?.map((other) => (other.id === job.id ? job : other)));
        this.news.set(`${job.technician?.name} now has: ${job.problem}`);
    }

    protected welcome(technician: Technician): void {
        this.technicians.update((technicians) =>
            [...(technicians ?? []), technician].sort((a, b) => a.name.localeCompare(b.name)),
        );
    }
}
