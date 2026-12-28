const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** How long ago something happened, in the words an office would use: "20 minutes", "3 days". */
export function timeSince(then: Date, now: Date): string {
    const passed = Math.max(0, now.getTime() - then.getTime());
    if (passed < MINUTE) return 'less than a minute';
    if (passed < HOUR) return count(passed / MINUTE, 'minute');
    if (passed < DAY) return count(passed / HOUR, 'hour');
    return count(passed / DAY, 'day');
}

function count(amount: number, unit: string): string {
    const whole = Math.floor(amount);
    return `${whole} ${unit}${whole === 1 ? '' : 's'}`;
}
