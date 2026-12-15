import { z } from 'zod';

/**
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

// Fields every downtime for a group of hosts has (host group, container)
const groupDowntimeBaseSchema = z.object({
    command: z.string(),           // Host downtime command sent for every host
    source: z.string().optional(),
    author_input: z.string().optional(),
    comment: z.string(),
    start: z.number().int(),       // Unix timestamp
    end: z.number().int(),         // Unix timestamp
    downtimetype: z.number().int().min(0).max(3),
    include_services: z.boolean(),
    host_count: z.number().int()   // Number of hosts that got a downtime
});

// hostgroup_downtime_create
export const hostgroupDowntimeDataSchema = groupDowntimeBaseSchema.extend({
    hostgroup_uuid: z.string()
});
export type HostgroupDowntimeData = z.infer<typeof hostgroupDowntimeDataSchema>;

// container_downtime_create
export const containerDowntimeDataSchema = groupDowntimeBaseSchema.extend({
    is_recursive: z.boolean()
});
export type ContainerDowntimeData = z.infer<typeof containerDowntimeDataSchema>;

// satellite_downtime_create (DistributeModule)
export const satelliteDowntimeDataSchema = groupDowntimeBaseSchema;
export type SatelliteDowntimeData = z.infer<typeof satelliteDowntimeDataSchema>;

// host|service|hostgroup|container|satellite_recurring_downtime_create / _delete
// Recurring downtimes are only stored in openITCOCKPIT, a cronjob sends the downtimes later. So there is no command.
export const recurringDowntimeDataSchema = z.object({
    source: z.string().optional(),
    object_type: z.enum(['host', 'service', 'hostgroup', 'container', 'satellite']),
    host_uuid: z.string().optional(),
    service_uuid: z.string().optional(),
    hostgroup_uuid: z.string().optional(),
    systemdowntime_id: z.number().int().nullable(),
    author_input: z.string().optional(),     // create
    downtime_author: z.string().optional(),  // delete: author of the deleted downtime, not the user who deleted it
    comment: z.string(),
    weekdays: z.array(z.number().int().min(1).max(7)),  // 1 = Monday ... 7 = Sunday
    day_of_month: z.string(),                // e.g. "1,15", empty if not used
    from_time: z.string(),                   // "HH:MM" in server time, see timezone
    timezone: z.string(),                    // Server timezone
    duration: z.number().int(),              // Minutes
    downtimetype: z.number().int().min(0).max(3).optional(),  // Not for services
    include_services: z.boolean().optional(),
    is_recursive: z.boolean().optional()     // Containers only
});
export type RecurringDowntimeData = z.infer<typeof recurringDowntimeDataSchema>;

// Fields every deleted downtime has
const downtimeDeleteBaseSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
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

// host_ack_create
export const hostAckDataSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    author_input: z.string().optional(),
    comment: z.string(),
    sticky: z.boolean(),
    notify: z.boolean(),
    include_services: z.boolean()
});
export type HostAckData = z.infer<typeof hostAckDataSchema>;

// service_ack_create
export const serviceAckDataSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    service_uuid: z.string(),
    author_input: z.string().optional(),
    comment: z.string(),
    sticky: z.boolean(),
    notify: z.boolean()
});
export type ServiceAckData = z.infer<typeof serviceAckDataSchema>;

// Fields every deleted acknowledgement has
const ackDeleteBaseSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    ack_author: z.string(),        // Author of the deleted acknowledgement, not the user who deleted it
    comment: z.string(),
    entry_time: z.number().int(),  // Unix timestamp, 0 if the acknowledgement was not found
    sticky: z.boolean(),
    notify: z.boolean().optional()  // missing in older entries
});

// host_ack_delete
export const hostAckDeleteDataSchema = ackDeleteBaseSchema;
export type HostAckDeleteData = z.infer<typeof hostAckDeleteDataSchema>;

// service_ack_delete
export const serviceAckDeleteDataSchema = ackDeleteBaseSchema.extend({
    service_uuid: z.string()
});
export type ServiceAckDeleteData = z.infer<typeof serviceAckDeleteDataSchema>;

// host_notifications_enable, host_notifications_disable
export const hostNotificationsDataSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    include_services: z.boolean()
});
export type HostNotificationsData = z.infer<typeof hostNotificationsDataSchema>;

// service_notifications_enable, service_notifications_disable
export const serviceNotificationsDataSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    service_uuid: z.string()
});
export type ServiceNotificationsData = z.infer<typeof serviceNotificationsDataSchema>;

// host_flapdetection_enable, host_flapdetection_disable
export const hostFlapDetectionDataSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string()
});
export type HostFlapDetectionData = z.infer<typeof hostFlapDetectionDataSchema>;

// service_flapdetection_enable, service_flapdetection_disable
export const serviceFlapDetectionDataSchema = hostFlapDetectionDataSchema.extend({
    service_uuid: z.string()
});
export type ServiceFlapDetectionData = z.infer<typeof serviceFlapDetectionDataSchema>;

// host_active_checks_enable, host_active_checks_disable
export const hostActiveChecksDataSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string()
});
export type HostActiveChecksData = z.infer<typeof hostActiveChecksDataSchema>;

// service_active_checks_enable, service_active_checks_disable
export const serviceActiveChecksDataSchema = hostActiveChecksDataSchema.extend({
    service_uuid: z.string()
});
export type ServiceActiveChecksData = z.infer<typeof serviceActiveChecksDataSchema>;

// Instance wide commands without object: system_notifications_*, system_flapdetection_*, system_freshness_checks_*
export const systemCommandDataSchema = z.object({
    command: z.string(),
    source: z.string().optional()
});
export type SystemCommandData = z.infer<typeof systemCommandDataSchema>;

// host_custom_notification
export const hostCustomNotificationDataSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    author_input: z.string().optional(),
    comment: z.string(),
    options: z.number().int(),   // Naemon bitmask: 1 = broadcast, 2 = forced, 4 = increment
    broadcast: z.boolean(),
    forced: z.boolean()
});
export type HostCustomNotificationData = z.infer<typeof hostCustomNotificationDataSchema>;

// service_custom_notification
export const serviceCustomNotificationDataSchema = hostCustomNotificationDataSchema.extend({
    service_uuid: z.string()
});
export type ServiceCustomNotificationData = z.infer<typeof serviceCustomNotificationDataSchema>;

// host_reschedule
export const hostRescheduleDataSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    include_services: z.boolean()
});
export type HostRescheduleData = z.infer<typeof hostRescheduleDataSchema>;

// service_reschedule
export const serviceRescheduleDataSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    service_uuid: z.string()
});
export type ServiceRescheduleData = z.infer<typeof serviceRescheduleDataSchema>;

// host_passive_result
export const hostPassiveResultDataSchema = z.object({
    command: z.string(),
    source: z.string().optional(),
    host_uuid: z.string(),
    state: z.number().int(),        // 0 = Up, 1 = Down, 2 = Unreachable
    output: z.string(),
    force_hardstate: z.boolean(),
    repetitions: z.number().int()   // How often the check result was sent
});
export type HostPassiveResultData = z.infer<typeof hostPassiveResultDataSchema>;

// service_passive_result, state: 0 = Ok, 1 = Warning, 2 = Critical, 3 = Unknown
export const servicePassiveResultDataSchema = hostPassiveResultDataSchema.extend({
    service_uuid: z.string()
});
export type ServicePassiveResultData = z.infer<typeof servicePassiveResultDataSchema>;

export type EventlogDataShape =
    'user'
    | 'host_downtime'
    | 'service_downtime'
    | 'hostgroup_downtime'
    | 'recurring_downtime'
    | 'container_downtime'
    | 'satellite_downtime'
    | 'host_downtime_delete'
    | 'service_downtime_delete'
    | 'host_ack'
    | 'service_ack'
    | 'host_ack_delete'
    | 'service_ack_delete'
    | 'host_notifications'
    | 'service_notifications'
    | 'host_flapdetection'
    | 'service_flapdetection'
    | 'host_custom_notification'
    | 'service_custom_notification'
    | 'host_reschedule'
    | 'service_reschedule'
    | 'host_passive_result'
    | 'service_passive_result'
    | 'host_active_checks'
    | 'service_active_checks'
    | 'system_command';

/**
 * Event type => data shape
 */
export const EVENTLOG_TYPE_SHAPES: Record<string, EventlogDataShape> = {
    login: 'user',
    user_delete: 'user',
    user_password_change: 'user',
    host_downtime_create: 'host_downtime',
    service_downtime_create: 'service_downtime',
    hostgroup_downtime_create: 'hostgroup_downtime',
    container_downtime_create: 'container_downtime',
    satellite_downtime_create: 'satellite_downtime',
    host_recurring_downtime_create: 'recurring_downtime',
    host_recurring_downtime_delete: 'recurring_downtime',
    service_recurring_downtime_create: 'recurring_downtime',
    service_recurring_downtime_delete: 'recurring_downtime',
    hostgroup_recurring_downtime_create: 'recurring_downtime',
    hostgroup_recurring_downtime_delete: 'recurring_downtime',
    container_recurring_downtime_create: 'recurring_downtime',
    container_recurring_downtime_delete: 'recurring_downtime',
    satellite_recurring_downtime_create: 'recurring_downtime',
    satellite_recurring_downtime_delete: 'recurring_downtime',
    host_downtime_delete: 'host_downtime_delete',
    service_downtime_delete: 'service_downtime_delete',
    host_ack_create: 'host_ack',
    host_ack_delete: 'host_ack_delete',
    service_ack_create: 'service_ack',
    service_ack_delete: 'service_ack_delete',
    host_notifications_enable: 'host_notifications',
    host_notifications_disable: 'host_notifications',
    service_notifications_enable: 'service_notifications',
    service_notifications_disable: 'service_notifications',
    host_flapdetection_enable: 'host_flapdetection',
    host_flapdetection_disable: 'host_flapdetection',
    service_flapdetection_enable: 'service_flapdetection',
    service_flapdetection_disable: 'service_flapdetection',
    host_custom_notification: 'host_custom_notification',
    service_custom_notification: 'service_custom_notification',
    host_reschedule: 'host_reschedule',
    service_reschedule: 'service_reschedule',
    host_passive_result: 'host_passive_result',
    service_passive_result: 'service_passive_result',
    host_active_checks_enable: 'host_active_checks',
    host_active_checks_disable: 'host_active_checks',
    service_active_checks_enable: 'service_active_checks',
    service_active_checks_disable: 'service_active_checks',
    system_notifications_enable: 'system_command',
    system_notifications_disable: 'system_command',
    system_flapdetection_enable: 'system_command',
    system_flapdetection_disable: 'system_command',
    system_freshness_checks_enable: 'system_command',
    system_freshness_checks_disable: 'system_command'
};

export type ParsedEventlogData =
    | { shape: 'user', data: UserData }
    | { shape: 'host_downtime', data: HostDowntimeData }
    | { shape: 'service_downtime', data: ServiceDowntimeData }
    | { shape: 'hostgroup_downtime', data: HostgroupDowntimeData }
    | { shape: 'container_downtime', data: ContainerDowntimeData }
    | { shape: 'satellite_downtime', data: SatelliteDowntimeData }
    | { shape: 'recurring_downtime', data: RecurringDowntimeData }
    | { shape: 'host_downtime_delete', data: HostDowntimeDeleteData }
    | { shape: 'service_downtime_delete', data: ServiceDowntimeDeleteData }
    | { shape: 'host_ack', data: HostAckData }
    | { shape: 'service_ack', data: ServiceAckData }
    | { shape: 'host_ack_delete', data: HostAckDeleteData }
    | { shape: 'service_ack_delete', data: ServiceAckDeleteData }
    | { shape: 'host_notifications', data: HostNotificationsData }
    | { shape: 'service_notifications', data: ServiceNotificationsData }
    | { shape: 'host_flapdetection', data: HostFlapDetectionData }
    | { shape: 'service_flapdetection', data: ServiceFlapDetectionData }
    | { shape: 'host_custom_notification', data: HostCustomNotificationData }
    | { shape: 'service_custom_notification', data: ServiceCustomNotificationData }
    | { shape: 'host_reschedule', data: HostRescheduleData }
    | { shape: 'service_reschedule', data: ServiceRescheduleData }
    | { shape: 'host_passive_result', data: HostPassiveResultData }
    | { shape: 'service_passive_result', data: ServicePassiveResultData }
    | { shape: 'host_active_checks', data: HostActiveChecksData }
    | { shape: 'service_active_checks', data: ServiceActiveChecksData }
    | { shape: 'system_command', data: SystemCommandData }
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
        case 'hostgroup_downtime': {
            const result = hostgroupDowntimeDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'hostgroup_downtime', data: result.data};
            }
            break;
        }
        case 'container_downtime': {
            const result = containerDowntimeDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'container_downtime', data: result.data};
            }
            break;
        }
        case 'satellite_downtime': {
            const result = satelliteDowntimeDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'satellite_downtime', data: result.data};
            }
            break;
        }
        case 'recurring_downtime': {
            const result = recurringDowntimeDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'recurring_downtime', data: result.data};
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
        case 'host_ack': {
            const result = hostAckDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'host_ack', data: result.data};
            }
            break;
        }
        case 'service_ack': {
            const result = serviceAckDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'service_ack', data: result.data};
            }
            break;
        }
        case 'host_ack_delete': {
            const result = hostAckDeleteDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'host_ack_delete', data: result.data};
            }
            break;
        }
        case 'service_ack_delete': {
            const result = serviceAckDeleteDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'service_ack_delete', data: result.data};
            }
            break;
        }
        case 'host_notifications': {
            const result = hostNotificationsDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'host_notifications', data: result.data};
            }
            break;
        }
        case 'service_notifications': {
            const result = serviceNotificationsDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'service_notifications', data: result.data};
            }
            break;
        }
        case 'host_flapdetection': {
            const result = hostFlapDetectionDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'host_flapdetection', data: result.data};
            }
            break;
        }
        case 'service_flapdetection': {
            const result = serviceFlapDetectionDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'service_flapdetection', data: result.data};
            }
            break;
        }
        case 'host_custom_notification': {
            const result = hostCustomNotificationDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'host_custom_notification', data: result.data};
            }
            break;
        }
        case 'service_custom_notification': {
            const result = serviceCustomNotificationDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'service_custom_notification', data: result.data};
            }
            break;
        }
        case 'host_reschedule': {
            const result = hostRescheduleDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'host_reschedule', data: result.data};
            }
            break;
        }
        case 'service_reschedule': {
            const result = serviceRescheduleDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'service_reschedule', data: result.data};
            }
            break;
        }
        case 'host_passive_result': {
            const result = hostPassiveResultDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'host_passive_result', data: result.data};
            }
            break;
        }
        case 'service_passive_result': {
            const result = servicePassiveResultDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'service_passive_result', data: result.data};
            }
            break;
        }
        case 'host_active_checks': {
            const result = hostActiveChecksDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'host_active_checks', data: result.data};
            }
            break;
        }
        case 'service_active_checks': {
            const result = serviceActiveChecksDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'service_active_checks', data: result.data};
            }
            break;
        }
        case 'system_command': {
            const result = systemCommandDataSchema.safeParse(data);
            if (result.success) {
                return {shape: 'system_command', data: result.data};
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
