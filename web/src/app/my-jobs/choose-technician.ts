import { httpResource } from '@angular/common/http';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Technician } from '../board/technician';

/** Until technicians can sign in, they say who they are by choosing their name. */
@Component({
    selector: 'app-choose-technician',
    imports: [RouterLink],
    template: `
        <h1>My jobs</h1>
        <p class="purpose">Choose your name to see the repairs you have been given.</p>
        @if (technicians.error()) {
            <div class="notice" role="alert">
                <p>The names didn't load. Check your signal.</p>
                <button type="button" (click)="technicians.reload()">Try again</button>
            </div>
        } @else if (technicians.hasValue()) {
            <ul>
                @for (technician of technicians.value(); track technician.id) {
                    <li>
                        <a [routerLink]="['/my-jobs', technician.id]">{{ technician.name }}</a>
                    </li>
                } @empty {
                    <li class="notice">
                        Nobody is on the list yet. The office adds you when it gives you a job.
                    </li>
                }
            </ul>
        } @else {
            <p class="notice" role="status">Loading the names…</p>
        }
        <p class="office"><a routerLink="/">Go to the office's board</a></p>
    `,
    styles: `
        :host {
            display: block;
            max-width: 560px;
            margin: 0 auto;
        }
        ul {
            margin: 0;
            padding: 0;
            list-style: none;
        }
        li a {
            display: flex;
            align-items: center;
            min-height: 60px;
            border-bottom: 1px solid var(--line);
            font-size: 20px;
            font-weight: 600;
            text-decoration: none;
        }
        li:first-child a {
            border-top: 1px solid var(--line);
        }
        .office {
            margin-top: 28px;
        }
    `,
})
export class ChooseTechnician {
    protected readonly technicians = httpResource<Technician[]>(() => '/api/technicians');
}
