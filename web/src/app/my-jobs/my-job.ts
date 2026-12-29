import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
    Component,
    ElementRef,
    Injector,
    afterNextRender,
    computed,
    inject,
    input,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { Job } from '../board/job';
import { timeSince } from '../board/time-since';

/** One repair on the technician's phone: where to go, what is broken, and a way to say it's done. */
@Component({
    selector: 'app-my-job',
    template: `
        <h3>{{ job().problem }}</h3>
        <p class="address">{{ job().address }}</p>
        <p>{{ job().customerName }}</p>
        @if (job().status === 'Done') {
            <p>Finished {{ since() }} ago</p>
        } @else {
            <p>Reported {{ since() }} ago</p>
            @if (asking()) {
                <p #question class="question" tabindex="-1">Is this repair finished?</p>
                <div class="answers">
                    <button type="button" [disabled]="saving()" (click)="finish()">
                        {{ saving() ? 'Saving…' : "Yes, it's done" }}
                    </button>
                    <button
                        type="button"
                        class="plain"
                        [disabled]="saving()"
                        (click)="asking.set(false)"
                    >
                        Not yet
                    </button>
                </div>
            } @else {
                <button
                    type="button"
                    class="plain"
                    [attr.aria-label]="'Mark as done: ' + job().problem"
                    (click)="ask()"
                >
                    Mark as done
                </button>
            }
            @if (failed()) {
                <p class="failed" role="alert">
                    That didn't save. Check your signal and try again.
                </p>
            }
        }
    `,
    styles: `
        :host {
            display: block;
            padding: 18px;
            border: 1px solid var(--line);
            border-radius: 10px;
            overflow-wrap: anywhere;
        }
        h3 {
            margin: 0 0 6px;
            font-size: 21px;
            font-weight: 600;
            line-height: 1.25;
        }
        p {
            margin: 0;
            color: var(--quiet);
        }
        .address {
            color: var(--ink);
            font-size: 19px;
        }
        /* Big enough for a thumb, or a glove. */
        button {
            width: 100%;
            min-height: 56px;
            margin-top: 14px;
            font-size: 18px;
        }
        .question {
            margin-top: 14px;
            color: var(--ink);
            font-size: 18px;
            font-weight: 600;
            outline: none;
        }
        .answers {
            display: flex;
            gap: 10px;
        }
        .failed {
            margin-top: 10px;
            color: var(--ink);
            font-weight: 600;
        }
    `,
})
export class MyJob {
    private readonly http = inject(HttpClient);
    private readonly injector = inject(Injector);
    private readonly question = viewChild<ElementRef<HTMLElement>>('question');

    readonly technicianId = input.required<string>();
    readonly job = input.required<Job>();
    readonly now = input.required<Date>();
    readonly finished = output<Job>();
    /** The office gave this job to someone else while the page was open. */
    readonly gone = output<Job>();

    /** Done can't be undone here, so a pocket or a slip of the thumb must not be enough. */
    protected readonly asking = signal(false);
    protected readonly saving = signal(false);
    protected readonly failed = signal(false);

    protected readonly since = computed(() =>
        timeSince(new Date(this.job().finishedAt ?? this.job().reportedAt), this.now()),
    );

    protected ask(): void {
        this.failed.set(false);
        this.asking.set(true);
        afterNextRender(() => this.question()?.nativeElement.focus(), { injector: this.injector });
    }

    protected finish(): void {
        if (this.saving()) return;
        this.saving.set(true);
        this.failed.set(false);
        const job = this.job();
        this.http
            .put<Job>(`/api/technicians/${this.technicianId()}/jobs/${job.id}/done`, null)
            .subscribe({
                next: (done) => this.finished.emit(done),
                error: (response: HttpErrorResponse) => {
                    this.saving.set(false);
                    if (response.status === 409) {
                        this.gone.emit(job);
                    } else {
                        this.failed.set(true);
                    }
                },
            });
    }
}
