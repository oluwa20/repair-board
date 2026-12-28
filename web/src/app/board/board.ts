import { httpResource } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { Job, JobStatus } from './job';
import { JobCard } from './job-card';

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
    imports: [JobCard],
    templateUrl: './board.html',
    styleUrl: './board.css',
})
export class Board {
    protected readonly jobs = httpResource<Job[]>(() => '/api/jobs');
    protected readonly now = signal(new Date());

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
}
