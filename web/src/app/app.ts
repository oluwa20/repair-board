import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
    selector: 'app-root',
    imports: [RouterOutlet],
    template: `<main><router-outlet /></main>`,
    styles: `
        :host {
            display: block;
            max-width: 1280px;
            margin: 0 auto;
            padding: 32px clamp(16px, 4vw, 48px) 64px;
        }
    `,
})
export class App {}
