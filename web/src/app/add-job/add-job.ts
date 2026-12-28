import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
    Component,
    ElementRef,
    afterNextRender,
    inject,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, ValidatorFn } from '@angular/forms';
import { Job } from '../board/job';

type Field = 'problem' | 'address' | 'customerName';

const FIELDS: { name: Field; label: string; missing: string; maxLength: number }[] = [
    {
        name: 'problem',
        label: 'What needs repairing?',
        missing: 'Enter what needs repairing.',
        maxLength: 500,
    },
    { name: 'address', label: 'Where?', missing: 'Enter the address to visit.', maxLength: 200 },
    {
        name: 'customerName',
        label: 'Who is the customer?',
        missing: "Enter the customer's name.",
        maxLength: 100,
    },
];

/** Refuses an empty answer, and one that is only spaces, as the API does. */
const answered: ValidatorFn = (control) => (control.value.trim() ? null : { missing: true });

/** What the office fills in while the customer is on the phone. */
@Component({
    selector: 'app-add-job',
    imports: [ReactiveFormsModule],
    templateUrl: './add-job.html',
    styleUrl: './add-job.css',
})
export class AddJob {
    private readonly http = inject(HttpClient);
    private readonly element = viewChild.required<ElementRef<HTMLElement>>('formElement');

    readonly added = output<Job>();
    readonly closed = output<void>();

    protected readonly fields = FIELDS;
    protected readonly form = inject(NonNullableFormBuilder).group({
        problem: ['', answered],
        address: ['', answered],
        customerName: ['', answered],
    });
    protected readonly tried = signal(false);
    protected readonly saving = signal(false);
    protected readonly failed = signal(false);
    /** What the API refused, by field. */
    protected readonly refused = signal<Partial<Record<Field, string>>>({});

    constructor() {
        afterNextRender(() => this.focus('input'));
    }

    protected problemWith(field: (typeof FIELDS)[number]): string | undefined {
        if (!this.tried()) return undefined;
        return this.form.controls[field.name].invalid ? field.missing : this.refused()[field.name];
    }

    protected save(): void {
        if (this.saving()) return;
        this.tried.set(true);
        this.failed.set(false);
        this.refused.set({});
        if (this.form.invalid) {
            this.focus('input.ng-invalid');
            return;
        }

        this.saving.set(true);
        this.http.post<Job>('/api/jobs', this.form.getRawValue()).subscribe({
            next: (job) => this.added.emit(job),
            error: (response: HttpErrorResponse) => {
                this.saving.set(false);
                const errors: Partial<Record<Field, string[]>> | undefined = response.error?.errors;
                if (response.status === 400 && errors) {
                    this.refused.set(
                        Object.fromEntries(
                            Object.entries(errors).map(([field, messages]) => [field, messages[0]]),
                        ),
                    );
                } else {
                    this.failed.set(true);
                }
            },
        });
    }

    private focus(selector: string): void {
        this.element().nativeElement.querySelector<HTMLElement>(selector)?.focus();
    }
}
