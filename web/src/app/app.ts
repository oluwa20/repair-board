import { Component } from '@angular/core';
import { Board } from './board/board';

@Component({
    selector: 'app-root',
    imports: [Board],
    template: `
        <header>
            <h1>Repair board</h1>
            <p>Every repair job in one place, from the first call to the finished repair.</p>
        </header>
        <main><app-board /></main>
    `,
    styles: `
        :host {
            display: block;
            max-width: 1280px;
            margin: 0 auto;
            padding: 32px clamp(16px, 4vw, 48px) 64px;
        }
        h1 {
            margin: 0;
            font-size: clamp(32px, 5vw, 44px);
            font-weight: 600;
            line-height: 1.05;
            letter-spacing: -0.01em;
        }
        p {
            max-width: 60ch;
            margin: 8px 0 28px;
            color: var(--quiet);
            font-size: 19px;
        }
    `,
})
export class App {}
