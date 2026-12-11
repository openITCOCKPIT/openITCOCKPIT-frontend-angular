/**
 * ITC-3897
 * Formatting helpers for the event log data components.
 */

/**
 * Formats a Unix timestamp in the given timezone (user timezone).
 * Falls back to the browser timezone if none is given.
 */
export function formatEventlogTimestamp(timestamp: number, timezone?: string): string {
    const options: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    };
    if (timezone) {
        options.timeZone = timezone;
    }

    try {
        return new Intl.DateTimeFormat(undefined, options).format(new Date(timestamp * 1000));
    } catch (e) {
        // Unknown timezone
        delete options.timeZone;
        return new Intl.DateTimeFormat(undefined, options).format(new Date(timestamp * 1000));
    }
}

/**
 * Additional command that is sent for the services if a host command includes the services (data.include_services).
 * For acknowledgements openITCOCKPIT sends ACKNOWLEDGE_SVC_PROBLEM for every service of the host that is not Ok,
 * for reschedules SCHEDULE_FORCED_SVC_CHECK for every active service of the host.
 */
export const INCLUDE_SERVICES_COMMANDS: Record<string, string> = {
    SCHEDULE_HOST_DOWNTIME: 'SCHEDULE_HOST_SVC_DOWNTIME',
    ENABLE_HOST_NOTIFICATIONS: 'ENABLE_HOST_SVC_NOTIFICATIONS',
    DISABLE_HOST_NOTIFICATIONS: 'DISABLE_HOST_SVC_NOTIFICATIONS',
    ACKNOWLEDGE_HOST_PROBLEM: 'ACKNOWLEDGE_SVC_PROBLEM',
    SCHEDULE_FORCED_HOST_CHECK: 'SCHEDULE_FORCED_SVC_CHECK'
};

/**
 * Host states: label (translation key) and CSS class
 */
export const HOST_STATES: Record<number, { label: string, className: string }> = {
    0: {label: 'Up', className: 'bg-up'},
    1: {label: 'Down', className: 'bg-down'},
    2: {label: 'Unreachable', className: 'bg-unreachable'}
};

/**
 * Service states: label (translation key) and CSS class
 */
export const SERVICE_STATES: Record<number, { label: string, className: string }> = {
    0: {label: 'Ok', className: 'bg-ok'},
    1: {label: 'Warning', className: 'bg-warning'},
    2: {label: 'Critical', className: 'bg-critical'},
    3: {label: 'Unknown', className: 'bg-unknown'}
};

/**
 * Formats a duration in seconds, e.g. "1 d 2 h 30 min"
 */
export function formatEventlogDuration(seconds: number): string {
    if (seconds <= 0) {
        return '0 min';
    }

    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    const parts: string[] = [];
    if (days > 0) {
        parts.push(`${days} d`);
    }
    if (hours > 0) {
        parts.push(`${hours} h`);
    }
    if (minutes > 0) {
        parts.push(`${minutes} min`);
    }
    if (parts.length === 0) {
        parts.push(`${seconds} s`);
    }
    return parts.join(' ');
}

/**
 * Translation keys of the weekdays of recurring downtimes (1 = Monday ... 7 = Sunday)
 */
export const WEEKDAY_LABELS: Record<number, string> = {
    1: 'Monday',
    2: 'Tuesday',
    3: 'Wednesday',
    4: 'Thursday',
    5: 'Friday',
    6: 'Saturday',
    7: 'Sunday'
};

/**
 * Offset of the timezone to UTC in minutes at the given time
 */
function getTimezoneOffsetMinutes(date: Date, timezone: string): number {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).formatToParts(date);
    const get = (type: string): number => Number(parts.find(part => part.type === type)?.value);
    const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
    return Math.round((asUtc - date.getTime()) / 60000);
}

/**
 * Converts the start time of a recurring downtime ("HH:MM" in server time) to the user timezone,
 * like the list of recurring downtimes does. Uses the offsets of today.
 * Returns the stored time if a timezone is missing or unknown.
 */
export function formatRecurringDowntimeTime(fromTime: string, serverTimezone: string, userTimezone?: string): string {
    const match = /^(\d{1,2}):(\d{2})/.exec(fromTime);
    if (!match || !userTimezone || userTimezone === serverTimezone) {
        return fromTime;
    }

    try {
        const now = new Date();
        const wallClock = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), Number(match[1]), Number(match[2]));
        const instant = wallClock - getTimezoneOffsetMinutes(new Date(wallClock), serverTimezone) * 60000;
        return new Intl.DateTimeFormat(undefined, {
            timeZone: userTimezone,
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(instant));
    } catch (e) {
        // Unknown timezone
        return fromTime;
    }
}

/**
 * Translation keys of the downtime types, the same as in the maintenance modal
 */
export const DOWNTIME_TYPE_LABELS: Record<number, string> = {
    0: 'Individual hosts',
    1: 'Hosts including services',
    2: 'Hosts and dependent Hosts (triggered)',
    3: 'Hosts and dependent Hosts (non-triggered)'
};

/**
 * Value of the generic fallback as readable string
 */
export function formatEventlogGenericValue(value: unknown): string {
    if (value === null || value === undefined) {
        return '';
    }
    if (typeof value === 'object') {
        return JSON.stringify(value);
    }
    return String(value);
}
