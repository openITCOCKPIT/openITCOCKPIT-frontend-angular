import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { KeyValuePipe } from '@angular/common';
import { TranslocoDirective } from '@jsverse/transloco';
import { Eventlog } from '../eventlogs.interface';
import { parseEventlogData } from '../eventlog-data.schemas';
import {
    DOWNTIME_TYPE_LABELS,
    HOST_STATES,
    INCLUDE_SERVICES_COMMANDS,
    SERVICE_STATES,
    formatEventlogDuration,
    formatEventlogGenericValue,
    formatEventlogTimestamp,
    formatRecurringDowntimeTime,
    WEEKDAY_LABELS
} from './eventlog-data.format';

/**
 * ITC-3897
 * Details of the event data, shown in the expandable row of the event log.
 * Renders a dedicated view per data shape, or all keys and values if the data does not match its schema.
 */
@Component({
    selector: 'oitc-eventlog-data-details',
    imports: [
        TranslocoDirective,
        KeyValuePipe
    ],
    templateUrl: './eventlog-data-details.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EventlogDataDetailsComponent {
    public readonly event = input.required<Eventlog>();
    public readonly timezone = input<string | undefined>(undefined);

    public readonly parsed = computed(() => parseEventlogData(this.event().type, this.event().data));

    public readonly downtimeTypeLabels = DOWNTIME_TYPE_LABELS;
    public readonly weekdayLabels = WEEKDAY_LABELS;
    public readonly hostStates = HOST_STATES;
    public readonly includeServicesCommands = INCLUDE_SERVICES_COMMANDS;
    public readonly serviceStates = SERVICE_STATES;

    /**
     * Start time of a recurring downtime in the user timezone
     */
    public formatRecurringTime(fromTime: string, serverTimezone: string): string {
        return formatRecurringDowntimeTime(fromTime, serverTimezone, this.timezone());
    }

    public formatTimestamp(timestamp: number): string {
        return formatEventlogTimestamp(timestamp, this.timezone());
    }

    public formatDuration(seconds: number): string {
        return formatEventlogDuration(seconds);
    }

    public formatValue(value: unknown): string {
        return formatEventlogGenericValue(value);
    }

    /**
     * The free text "author" of the command is only interesting if it differs from the authenticated user
     */
    public showAuthorInput(authorInput: string | undefined): boolean {
        return !!authorInput && authorInput !== this.event().user_name;
    }

    // Keep the original key order in the generic fallback
    public readonly keepOrder = (): number => 0;
}
