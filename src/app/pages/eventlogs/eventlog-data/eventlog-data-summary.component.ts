import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { Eventlog } from '../eventlogs.interface';
import { parseEventlogData } from '../eventlog-data.schemas';
import {
    DOWNTIME_TYPE_LABELS,
    formatEventlogTimestamp,
    formatRecurringDowntimeTime,
    HOST_STATES,
    SERVICE_STATES,
    WEEKDAY_LABELS
} from './eventlog-data.format';

/**
 * ITC-3897
 * One line summary of the event data, shown in the "Details" column of the event log.
 */
@Component({
    selector: 'oitc-eventlog-data-summary',
    imports: [
        TranslocoDirective
    ],
    templateUrl: './eventlog-data-summary.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EventlogDataSummaryComponent {
    public readonly event = input.required<Eventlog>();
    public readonly timezone = input<string | undefined>(undefined);

    public readonly parsed = computed(() => parseEventlogData(this.event().type, this.event().data));

    public readonly downtimeTypeLabels = DOWNTIME_TYPE_LABELS;
    public readonly weekdayLabels = WEEKDAY_LABELS;
    public readonly hostStates = HOST_STATES;
    public readonly serviceStates = SERVICE_STATES;

    /**
     * Whether the template renders anything for the event. Must match the conditions in the template.
     */
    public readonly hasSummary = computed((): boolean => {
        const p = this.parsed();
        switch (p.shape) {
            case 'host_downtime':
            case 'service_downtime':
            case 'host_downtime_delete':
            case 'service_downtime_delete':
            case 'hostgroup_downtime':
            case 'container_downtime':
            case 'satellite_downtime':
            case 'recurring_downtime':
                // Time range or schedule is always shown
                return true;
            case 'host_ack':
                return p.data.host_state === 0 || p.data.include_services || p.data.sticky || p.data.notify || !!p.data.comment;
            case 'service_ack':
                return p.data.service_state === 0 || p.data.sticky || p.data.notify || !!p.data.comment;
            case 'host_ack_delete':
            case 'service_ack_delete':
                return p.data.sticky || !!p.data.notify || !!p.data.comment;
            case 'host_notifications':
                return p.data.include_services || p.data.notifications_enabled_before === this.isEnableEvent();
            case 'service_notifications':
                return p.data.notifications_enabled_before === this.isEnableEvent();
            case 'host_custom_notification':
            case 'service_custom_notification':
                return p.data.forced || p.data.broadcast || !!p.data.comment;
            case 'host_reschedule':
                return p.data.include_services;
            case 'service_reschedule':
                return p.data.active_checks_enabled === false;
            case 'host_passive_result':
            case 'service_passive_result':
                // State badge is always shown
                return true;
            case 'host_flapdetection':
            case 'service_flapdetection':
                return p.data.flap_detection_enabled_before === this.isEnableEvent();
            default:
                return false;
        }
    });

    /**
     * Whether the expandable details have something to show
     */
    public readonly hasDetails = computed((): boolean => {
        const p = this.parsed();
        return p.shape !== 'generic' || Object.keys(p.data).length > 0;
    });

    /**
     * Enable or disable event, e.g. host_notifications_enable
     */
    public isEnableEvent(): boolean {
        return this.event().type.endsWith('_enable');
    }

    /**
     * Start time of a recurring downtime in the user timezone
     */
    public formatRecurringTime(fromTime: string, serverTimezone: string): string {
        return formatRecurringDowntimeTime(fromTime, serverTimezone, this.timezone());
    }

    public formatTimestamp(timestamp: number): string {
        return formatEventlogTimestamp(timestamp, this.timezone());
    }
}
