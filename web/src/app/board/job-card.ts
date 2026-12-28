import { Component, computed, input } from '@angular/core';
import { Job } from './job';
import { timeSince } from './time-since';

/** One job on the board: what is broken, where, and for whom. */
@Component({
    selector: 'app-job-card',
    template: `
        <h3>{{ job().problem }}</h3>
        <p>{{ job().address }}</p>
        <p>{{ job().customerName }}</p>
        @if (job().status === 'New') {
            <p class="waiting">Waiting {{ since() }}</p>
        } @else {
            <p>Reported {{ since() }} ago</p>
        }
    `,
    styles: `
        :host {
            display: block;
            padding: 14px 16px 12px;
            border: 1px solid var(--line);
            border-radius: 6px;
            background: var(--ground);
            overflow-wrap: anywhere;
        }
        h3 {
            margin: 0 0 6px;
            font-size: 18px;
            font-weight: 600;
            line-height: 1.25;
        }
        p {
            margin: 0;
            color: var(--quiet);
            font-size: 16px;
        }
        p:last-child {
            margin-top: 8px;
        }
        .waiting {
            color: var(--waiting);
            font-weight: 600;
        }
    `,
})
export class JobCard {
    readonly job = input.required<Job>();
    readonly now = input.required<Date>();

    protected readonly since = computed(() =>
        timeSince(new Date(this.job().reportedAt), this.now()),
    );
}
