import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, OnDestroy, OnInit } from '@angular/core';
import {
    CardBodyComponent,
    CardComponent,
    CardFooterComponent,
    CardHeaderComponent,
    CardTitleDirective,
    ColComponent,
    ContainerComponent,
    FormControlDirective,
    FormDirective,
    InputGroupComponent,
    InputGroupTextDirective,
    NavComponent,
    NavItemComponent,
    RowComponent,
    TableDirective
} from '@coreui/angular';
import { DebounceDirective } from '../../../directives/debounce.directive';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { FormsModule } from '@angular/forms';
import { MatSort, MatSortHeader, Sort } from '@angular/material/sort';
import { formatDate } from '@angular/common';
import { NoRecordsComponent } from '../../../layouts/coreui/no-records/no-records.component';
import {
    PaginateOrScrollComponent
} from '../../../layouts/coreui/paginator/paginate-or-scroll/paginate-or-scroll.component';
import { TableLoaderComponent } from '../../../layouts/primeng/loading/table-loader/table-loader.component';
import { TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';
import { XsButtonDirective } from '../../../layouts/coreui/xsbutton-directive/xsbutton.directive';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { PaginatorChangeEvent } from '../../../layouts/coreui/paginator/paginator.interface';
import {
    HostBrowserMenuConfig,
    HostsBrowserMenuComponent
} from '../../hosts/hosts-browser-menu/hosts-browser-menu.component';
import { EventlogsService } from '../eventlogs.service';
import { EventlogsObject, EventlogsObjectParams, getDefaultEventlogsObjectParams } from '../eventlogs.interface';
import { EventlogDataSummaryComponent } from '../eventlog-data/eventlog-data-summary.component';
import { EventlogDataDetailsComponent } from '../eventlog-data/eventlog-data-details.component';
import { TimezoneService } from '../../../services/timezone.service';
import { MultiSelectChangeEvent } from '@openng/optimus-ui/multiselect';
import {
    MultiSelectOptgroupComponent
} from '../../../layouts/primeng/multi-select/multi-select-optgroup/multi-select-optgroup.component';
import { SelectItemOptionGroup } from '../../../layouts/primeng/select.interface';
import { buildEventlogTypeOptions } from '../eventlog-type-options';

@Component({
    selector: 'oitc-eventlogs-host',
    imports: [
        CardBodyComponent,
        CardComponent,
        CardFooterComponent,
        CardHeaderComponent,
        CardTitleDirective,
        ColComponent,
        ContainerComponent,
        DebounceDirective,
        EventlogDataDetailsComponent,
        EventlogDataSummaryComponent,
        FaIconComponent,
        FormControlDirective,
        FormDirective,
        FormsModule,
        HostsBrowserMenuComponent,
        InputGroupComponent,
        InputGroupTextDirective,
        MatSort,
        MatSortHeader,
        MultiSelectOptgroupComponent,
        NavComponent,
        NavItemComponent,
        NoRecordsComponent,
        PaginateOrScrollComponent,
        RowComponent,
        TableDirective,
        TableLoaderComponent,
        TranslocoDirective,
        TranslocoPipe,
        XsButtonDirective
    ],
    templateUrl: './eventlogs-host.component.html',
    styleUrl: './eventlogs-host.component.css',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EventlogsHostComponent implements OnInit, OnDestroy {
    private readonly EventlogsService = inject(EventlogsService);
    private readonly TimezoneService = inject(TimezoneService);
    private readonly route = inject(ActivatedRoute);
    private readonly cdr = inject(ChangeDetectorRef);

    private hostId: number = 0;
    public hostBrowserConfig?: HostBrowserMenuConfig;

    public params: EventlogsObjectParams = getDefaultEventlogsObjectParams();
    public eventlogs?: EventlogsObject;
    public hideFilter: boolean = true;

    public from = formatDate(this.params['filter[from]'], 'yyyy-MM-ddTHH:mm', 'en-US');
    public to = formatDate(this.params['filter[to]'], 'yyyy-MM-ddTHH:mm', 'en-US');

    // Type filter, only the event types of hosts, grouped by category. No type selected = all of them.
    public selectedTypes: string[] = [];
    public typeOptions: SelectItemOptionGroup[] = [];

    public userTimezone?: string;

    // Ids of the events with an expanded detail row
    public expandedEvents: Set<number> = new Set<number>();

    private subscriptions: Subscription = new Subscription();
    // Request of the last loadEventlogs(), cancelled by the next one so an older response never overwrites a newer one
    private loadSubscription?: Subscription;

    public ngOnInit(): void {
        this.hostId = Number(this.route.snapshot.paramMap.get('id'));

        this.hostBrowserConfig = {
            hostId: this.hostId,
            showReschedulingButton: false,
            showBackButton: true
        };

        this.subscriptions.add(this.TimezoneService.getTimezoneConfiguration().subscribe(timezone => {
            this.userTimezone = timezone.user_timezone;
            this.cdr.markForCheck();
        }));

        this.loadEventlogs();
    }

    public ngOnDestroy(): void {
        this.subscriptions.unsubscribe();
        this.loadSubscription?.unsubscribe();
    }

    public loadEventlogs(): void {
        this.params['filter[Eventlogs.type][]'] = this.selectedTypes;
        this.params['filter[from]'] = formatDate(new Date(this.from), 'dd.MM.y HH:mm', 'en-US');
        this.params['filter[to]'] = formatDate(new Date(this.to), 'dd.MM.y HH:mm', 'en-US');

        this.loadSubscription?.unsubscribe();
        this.loadSubscription = this.EventlogsService.getHost(this.hostId, this.params)
            .subscribe((result: EventlogsObject) => {
                this.eventlogs = result;
                if (this.typeOptions.length === 0) {
                    this.typeOptions = buildEventlogTypeOptions(result.typeCategories ?? {}, result.categoryTranslations ?? {}, result.typeTranslations);
                }
                this.cdr.markForCheck();
            });
    }

    public toggleEventDetails(id: number): void {
        if (this.expandedEvents.has(id)) {
            this.expandedEvents.delete(id);
        } else {
            this.expandedEvents.add(id);
        }
        this.cdr.markForCheck();
    }

    public isEventExpanded(id: number): boolean {
        return this.expandedEvents.has(id);
    }

    public toggleFilter(): void {
        this.hideFilter = !this.hideFilter;
    }

    public resetFilter(): void {
        this.params = getDefaultEventlogsObjectParams();
        this.from = formatDate(this.params['filter[from]'], 'yyyy-MM-ddTHH:mm', 'en-US');
        this.to = formatDate(this.params['filter[to]'], 'yyyy-MM-ddTHH:mm', 'en-US');
        this.selectedTypes = [];
        this.loadEventlogs();
    }

    public onPaginatorChange(change: PaginatorChangeEvent): void {
        this.params.page = change.page;
        this.params.scroll = change.scroll;
        this.loadEventlogs();
    }

    public onFilterChange(event: Event | MultiSelectChangeEvent): void {
        this.params.page = 1;
        this.loadEventlogs();
    }

    public onSortChange(sort: Sort): void {
        if (sort.direction) {
            this.params.sort = sort.active;
            this.params.direction = sort.direction;
            this.loadEventlogs();
        }
    }
}
