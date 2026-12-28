import { timeSince } from './time-since';

describe('timeSince', () => {
    const now = new Date('2027-01-04T12:00:00Z');

    it.each([
        ['2027-01-04T11:59:30Z', 'less than a minute'],
        ['2027-01-04T11:59:00Z', '1 minute'],
        ['2027-01-04T11:15:00Z', '45 minutes'],
        ['2027-01-04T10:59:00Z', '1 hour'],
        ['2027-01-03T12:01:00Z', '23 hours'],
        ['2027-01-01T12:00:00Z', '3 days'],
    ])('says how long ago %s was', (then, words) => {
        expect(timeSince(new Date(then), now)).toBe(words);
    });

    it('never counts below zero when the clocks disagree', () => {
        expect(timeSince(new Date('2027-01-04T12:00:20Z'), now)).toBe('less than a minute');
    });
});
