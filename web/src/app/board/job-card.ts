import { Component, input, output, signal } from '@angular/core';
import { AssignJob } from '../assign-job/assign-job';
import { Job } from './job';
import { Technician } from './technician';
import { timeSince } from './time-since';

/** One job on the board: what is broken, where, and for whom. */
@Component({
    selector: 'app-job-card',
    imports: [AssignJob],
    template: `
        <h3>{{ job().problem }}</h3>
        <p>{{ job().address }}</p>
        <p>{{ job().customerName }}</p>
        @if (job().status === 'New') {
            <p class="waiting">Waiting {{ since(job().reportedAt) }}</p>
        } @else if (job().finishedAt; as finishedAt) {
            <p>Finished {{ ago(finishedAt) }}</p>
        } @else {
            <p>Reported {{ ago(job().reportedAt) }}</p>
        }
        @if (job().technician; as technician) {
            <p class="technician">
                With {{ technician.name }}
                @if (job().status === 'Assigned' && technicians() && !changing()) {
                    <button type="button" class="link" (click)="changing.set(true)">Change</button>
                }
            </p>
        }
        @if (technicians(); as technicians) {
            @if (job().status === 'New' || changing()) {
                <app-assign-job
                    [job]="job()"
                    [technicians]="technicians"
                    (assigned)="changing.set(false); assigned.emit($event)"
                    (technicianAdded)="technicianAdded.emit($event)"
                />
            }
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
        p:nth-of-type(3) {
            margin-top: 8px;
        }
        .technician {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 4px 12px;
            color: var(--ink);
            font-weight: 600;
        }
        .link {
            min-height: 32px;
            padding: 0;
            border: 0;
            background: none;
            color: var(--ink);
            font-weight: 400;
            text-decoration: underline;
        }
        app-assign-job {
            display: block;
            margin-top: 12px;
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
    readonly technicians = input<Technician[]>();
    readonly assigned = output<Job>();
    readonly technicianAdded = output<Technician>();

    protected readonly changing = signal(false);

    protected since(time: string): string {
        return timeSince(new Date(time), this.now());
    }

    protected ago(time: string): string {
        return `${this.since(time)} ago`;
    }
}
