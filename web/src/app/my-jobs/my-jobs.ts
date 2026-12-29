import { httpResource } from '@angular/common/http';
import {
    Component,
    DestroyRef,
    ElementRef,
    computed,
    inject,
    input,
    linkedSignal,
    signal,
    viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Job } from '../board/job';
import { Technician } from '../board/technician';
import { MyJob } from './my-job';

interface TechnicianJobs {
    technician: Technician;
    jobs: Job[];
}

/** The technician's view, made for a phone: their own jobs, longest waiting first. */
@Component({
    selector: 'app-my-jobs',
    imports: [MyJob, RouterLink],
    templateUrl: './my-jobs.html',
    styleUrl: './my-jobs.css',
    host: { '(document:visibilitychange)': 'lookAgain()' },
})
export class MyJobs {
    /** From the address of the page. */
    readonly technicianId = input.required<string>();

    protected readonly latest = httpResource<TechnicianJobs>(
        () => `/api/technicians/${encodeURIComponent(this.technicianId())}/jobs`,
    );

    /** The last list that loaded. It stays when a refresh fails, so a bad signal doesn't hide the address. */
    protected readonly list = linkedSignal<TechnicianJobs | undefined, TechnicianJobs | undefined>({
        source: () => (this.latest.hasValue() ? this.latest.value() : undefined),
        computation: (loaded, previous) => loaded ?? previous?.value,
    });

    /** The list, unless it belongs to the technician whose page was open before this one. */
    protected readonly mine = computed(() =>
        this.list()?.technician.id === this.technicianId() ? this.list() : undefined,
    );
    protected readonly toDo = computed(
        () => this.mine()?.jobs.filter((job) => job.status !== 'Done') ?? [],
    );
    protected readonly done = computed(
        () =>
            this.mine()
                ?.jobs.filter((job) => job.status === 'Done')
                .sort((a, b) => Date.parse(b.finishedAt!) - Date.parse(a.finishedAt!)) ?? [],
    );
    protected readonly unknown = computed(() => this.latest.statusCode() === 404);
    protected readonly now = signal(new Date());
    protected readonly news = signal('');

    private readonly newsLine = viewChild<ElementRef<HTMLElement>>('newsLine');

    constructor() {
        const clock = setInterval(() => this.now.set(new Date()), 60_000);
        inject(DestroyRef).onDestroy(() => clearInterval(clock));
    }

    /** A phone comes out of a pocket hours later, so the list is fetched again when the page is back in view. */
    protected lookAgain(): void {
        if (document.visibilityState !== 'visible') return;
        this.now.set(new Date());
        this.latest.reload();
    }

    protected finish(done: Job): void {
        this.now.set(new Date());
        this.list.update(
            (list) =>
                list && {
                    ...list,
                    jobs: list.jobs.map((job) => (job.id === done.id ? done : job)),
                },
        );
        this.say(`Done: ${done.problem}`);
    }

    protected drop(gone: Job): void {
        this.list.update(
            (list) => list && { ...list, jobs: list.jobs.filter((job) => job.id !== gone.id) },
        );
        this.say(`The office gave this job to someone else: ${gone.problem}`);
    }

    /** The button that was pressed is gone, so the focus moves to the line that says what happened. */
    private say(news: string): void {
        this.news.set(news);
        this.newsLine()?.nativeElement.focus();
    }
}
