import { z } from 'zod';

/**
 * ITC-3897
 * zod schemas for the `data` field of an event log entry.
 * One schema per data shape, several event types can share the same shape.
 * If `data` does not match its schema (old entries, unknown types), the generic fallback is used.
 */

// login, user_delete, user_password_change
export const userDataSchema = z.object({
    user_email: z.string()
});
export type UserData = z.infer<typeof userDataSchema>;

// Fields every downtime has
const downtimeBaseSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    satellite_id: z.number().int().optional(),
    author_input: z.string().optional(),
    comment: z.string(),
    start: z.number().int(),   // Unix timestamp
    end: z.number().int()      // Unix timestamp
});

// host_downtime_create
export const hostDowntimeDataSchema = downtimeBaseSchema.extend({
    downtimetype: z.number().int().min(0).max(3),
    include_services: z.boolean()
});
export type HostDowntimeData = z.infer<typeof hostDowntimeDataSchema>;

// service_downtime_create
export const serviceDowntimeDataSchema = downtimeBaseSchema.extend({
    service_uuid: z.string()
});
export type ServiceDowntimeData = z.infer<typeof serviceDowntimeDataSchema>;

// Fields every deleted downtime has
const downtimeDeleteBaseSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    satellite_id: z.number().int().optional(),
    internal_downtime_id: z.number().int(),
    downtime_author: z.string(),   // Author of the deleted downtime, not the user who deleted it
    comment: z.string(),
    start: z.number().int(),       // Unix timestamp
    end: z.number().int()          // Unix timestamp
});

// host_downtime_delete
export const hostDowntimeDeleteDataSchema = downtimeDeleteBaseSchema.extend({
    include_services: z.boolean(),
    deleted_service_downtimes: z.number().int()
});
export type HostDowntimeDeleteData = z.infer<typeof hostDowntimeDeleteDataSchema>;

// service_downtime_delete
export const serviceDowntimeDeleteDataSchema = downtimeDeleteBaseSchema.extend({
    service_uuid: z.string()
});
export type ServiceDowntimeDeleteData = z.infer<typeof serviceDowntimeDeleteDataSchema>;

export type EventlogDataShape =
    'user'
    | 'host_downtime'
    | 'service_downtime'
    | 'host_downtime_delete'
    | 'service_downtime_delete';

/**
 * Event type => data shape
 */
export const EVENTLOG_TYPE_SHAPES: Record<string, EventlogDataShape> = {
    login: 'user',
    user_delete: 'user',
    user_password_change: 'user',
    host_downtime_create: 'host_downtime',
    service_downtime_create: 'service_downtime',
    host_downtime_delete: 'host_downtime_delete',
    service_downtime_delete: 'service_downtime_delete'
};

export type ParsedEventlogData =
    | { shape: 'user', data: UserData }
    | { shape: 'host_downtime', data: HostDowntimeData }
    | { shape: 'service_downtime', data: ServiceDowntimeData }
    | { shape: 'host_downtime_delete', data: HostDowntimeDeleteData }
    | { shape: 'service_downtime_delete', data: ServiceDowntimeDeleteData }
    | { shape: 'generic', data: Record<string, unknown> };

/**
 * Validates `data` against the schema of the given event type.
 * Returns the generic shape if the type is unknown or the validation fails.
 */
export function parseEventlogData(type: string, data: unknown): ParsedEventlogData {
    const shape = EVENTLOG_TYPE_SHAPES[type];

    switch (shape) {
        case 'user': {
            const result = userDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'user', data: result.data};
            }
            break;
        }
        case 'host_downtime': {
            const result = hostDowntimeDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'host_downtime', data: result.data};
            }
            break;
        }
        case 'service_downtime': {
            const result = serviceDowntimeDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'service_downtime', data: result.data};
            }
            break;
        }
        case 'host_downtime_delete': {
            const result = hostDowntimeDeleteDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'host_downtime_delete', data: result.data};
            }
            break;
        }
        case 'service_downtime_delete': {
            const result = serviceDowntimeDeleteDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'service_downtime_delete', data: result.data};
            }
            break;
        }
    }

    return {shape: 'generic', data: toRecord(data)};
}

function toRecord(data: unknown): Record<string, unknown> {
    if (data !== null && typeof data === 'object' && !Array.isArray(data)) {
        return data as Record<string, unknown>;
    }
    if (data === null || data === undefined || data === '') {
        return {};
    }
    // data was not valid JSON, the backend passes the raw string
    return {data: data};
}
