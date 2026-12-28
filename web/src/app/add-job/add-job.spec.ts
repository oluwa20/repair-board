import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddJob } from './add-job';

describe('AddJob', () => {
    let fixture: ComponentFixture<AddJob>;
    let api: HttpTestingController;
    let page: HTMLElement;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        api = TestBed.inject(HttpTestingController);
        fixture = TestBed.createComponent(AddJob);
        page = fixture.nativeElement;
        await fixture.whenStable();
    });

    afterEach(() => api.verify());

    it('names every detail that is missing and sends nothing', async () => {
        fill('address', '   ');
        await submit();

        expect(messages()).toEqual([
            'Enter what needs repairing.',
            'Enter the address to visit.',
            "Enter the customer's name.",
        ]);
    });

    it('says nothing is missing before the first try', () => {
        expect(messages()).toEqual([]);
    });

    it("shows the API's own reason beside the field", async () => {
        fillAll();
        await submit();
        api.expectOne('/api/jobs').flush(
            { errors: { address: ['Keep the address to visit to 200 characters.'] } },
            { status: 400, statusText: 'Bad Request' },
        );
        await fixture.whenStable();

        expect(messages()).toEqual(['Keep the address to visit to 200 characters.']);
        expect(input('address').getAttribute('aria-describedby')).toBe('address-wrong');
    });

    it('keeps what was typed when saving fails, and can try again', async () => {
        fillAll();
        await submit();
        api.expectOne('/api/jobs').flush(null, { status: 503, statusText: 'Unavailable' });
        await fixture.whenStable();

        expect(page.querySelector('[role=alert]')?.textContent).toContain("wasn't saved");
        expect(input('problem').value).toBe('Fridge is warm');

        await submit();
        expect(page.querySelector('[role=alert]')).toBeNull();
        api.expectOne('/api/jobs');
    });

    it('sends a job once, however often the button is pressed', async () => {
        fillAll();
        await submit();
        await submit();

        api.expectOne('/api/jobs');
        expect(page.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(true);
    });

    function fillAll() {
        fill('problem', 'Fridge is warm');
        fill('address', '3 Palm Close');
        fill('customerName', 'Tunde Bello');
    }

    function fill(field: string, value: string) {
        input(field).value = value;
        input(field).dispatchEvent(new Event('input'));
    }

    function input(field: string): HTMLInputElement {
        return page.querySelector<HTMLInputElement>(`#${field}`)!;
    }

    async function submit() {
        page.querySelector('form')!.dispatchEvent(new Event('submit'));
        await fixture.whenStable();
    }

    function messages(): (string | undefined)[] {
        return [...page.querySelectorAll('.wrong')].map((message) => message.textContent?.trim());
    }
});
