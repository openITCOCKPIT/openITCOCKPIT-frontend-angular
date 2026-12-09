import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { Eventlog } from '../eventlogs.interface';
import { parseEventlogData } from '../eventlog-data.schemas';
import { DOWNTIME_TYPE_LABELS, formatEventlogTimestamp } from './eventlog-data.format';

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

    public formatTimestamp(timestamp: number): string {
        return formatEventlogTimestamp(timestamp, this.timezone());
    }
}
