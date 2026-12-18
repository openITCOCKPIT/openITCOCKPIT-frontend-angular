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
