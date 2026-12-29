import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { Observable, of, switchMap, tap } from 'rxjs';
import { Job } from '../board/job';
import { Technician } from '../board/technician';

const SOMEONE_NEW = 'new';

/** Puts a technician on a job: someone from the list, or a new name typed on the spot. */
@Component({
    selector: 'app-assign-job',
    templateUrl: './assign-job.html',
    styleUrl: './assign-job.css',
})
export class AssignJob {
    private readonly http = inject(HttpClient);

    readonly job = input.required<Job>();
    readonly technicians = input.required<Technician[]>();
    readonly assigned = output<Job>();
    readonly technicianAdded = output<Technician>();

    protected readonly someoneNew = SOMEONE_NEW;
    protected readonly choice = signal('');
    protected readonly newName = signal('');
    protected readonly saving = signal(false);
    protected readonly wrong = signal('');

    /** With nobody on the list yet, the only way forward is to type a name. */
    protected readonly typing = computed(
        () => this.choice() === SOMEONE_NEW || this.technicians().length === 0,
    );

    protected assign(): void {
        if (this.saving()) return;
        const name = this.newName().trim();
        if (this.typing() ? !name : !this.choice()) {
            this.wrong.set(this.typing() ? "Enter the technician's name." : 'Choose a technician.');
            return;
        }

        this.wrong.set('');
        this.saving.set(true);
        this.technicianId(name)
            .pipe(
                switchMap((technicianId) =>
                    this.http.put<Job>(`/api/jobs/${this.job().id}/technician`, { technicianId }),
                ),
            )
            .subscribe({
                next: (job) => {
                    this.saving.set(false);
                    this.assigned.emit(job);
                },
                error: (response: HttpErrorResponse) => {
                    this.saving.set(false);
                    this.wrong.set(
                        response.status === 409
                            ? 'This job is already done, or it just changed. Refresh the board to see it.'
                            : "That didn't save. Try again.",
                    );
                },
            });
    }

    private technicianId(name: string): Observable<string> {
        if (!this.typing()) return of(this.choice());
        return this.http.post<Technician>('/api/technicians', { name }).pipe(
            tap((technician) => {
                // Now on the list, so trying again after a failure doesn't add the same person twice.
                this.technicianAdded.emit(technician);
                this.choice.set(technician.id);
            }),
            switchMap((technician) => of(technician.id)),
        );
    }
}
