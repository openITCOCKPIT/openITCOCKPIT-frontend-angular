import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, OnDestroy, OnInit } from '@angular/core';
import {
    CardBodyComponent,
    CardComponent,
    CardFooterComponent,
    CardHeaderComponent,
    CardTitleDirective,
    ColComponent,
    ContainerComponent,
    DropdownComponent,
    DropdownItemDirective,
    DropdownMenuDirective,
    DropdownToggleDirective,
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
import { PermissionDirective } from '../../../permissions/permission.directive';
import { TableLoaderComponent } from '../../../layouts/primeng/loading/table-loader/table-loader.component';
import { TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';
import { XsButtonDirective } from '../../../layouts/coreui/xsbutton-directive/xsbutton.directive';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { combineLatest, Subscription } from 'rxjs';
import { MultiSelectChangeEvent } from '@openng/optimus-ui/multiselect';
import { PaginatorChangeEvent } from '../../../layouts/coreui/paginator/paginator.interface';
import { EventlogsIndex, EventlogsIndexParams, getDefaultEventlogsIndexParams } from '../eventlogs.interface';
import { PermissionsService } from '../../../permissions/permissions.service';
import { EventlogsService } from '../eventlogs.service';
import { HttpParams } from '@angular/common/http';
import { IndexPage } from '../../../pages.interface';
import { EventlogDataSummaryComponent } from '../eventlog-data/eventlog-data-summary.component';
import { EventlogDataDetailsComponent } from '../eventlog-data/eventlog-data-details.component';
import { buildEventlogTypeOptions } from '../eventlog-type-options';
import { TimezoneService } from '../../../services/timezone.service';
import { MultiSelectOptgroupComponent } from '../../../layouts/primeng/multi-select/multi-select-optgroup/multi-select-optgroup.component';
import { SelectItemOptionGroup, SelectKeyValueString } from '../../../layouts/primeng/select.interface';
import { MultiSelectComponent } from '../../../layouts/primeng/multi-select/multi-select/multi-select.component';

@Component({
    selector: 'oitc-eventlogs-index',
    imports: [
        MultiSelectOptgroupComponent,
        MultiSelectComponent,
        CardBodyComponent,
        CardComponent,
        CardHeaderComponent,
        CardTitleDirective,
        ColComponent,
        ContainerComponent,
        DebounceDirective,
        FaIconComponent,
        FormControlDirective,
        FormDirective,
        FormsModule,
        InputGroupComponent,
        InputGroupTextDirective,
        MatSort,
        MatSortHeader,
        NavComponent,
        NavItemComponent,
        NoRecordsComponent,
        PaginateOrScrollComponent,
        PermissionDirective,
        RowComponent,
        TableDirective,
        TableLoaderComponent,
        TranslocoDirective,
        TranslocoPipe,
        XsButtonDirective,
        RouterLink,
        DropdownComponent,
        DropdownToggleDirective,
        DropdownMenuDirective,
        DropdownItemDirective,
        CardFooterComponent,
        EventlogDataSummaryComponent,
        EventlogDataDetailsComponent
    ],
    templateUrl: './eventlogs-index.component.html',
    styleUrl: './eventlogs-index.component.css',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EventlogsIndexComponent implements OnInit, OnDestroy, IndexPage {
    private EventlogsService: EventlogsService = inject(EventlogsService);
    private TimezoneService: TimezoneService = inject(TimezoneService);
    private PermissionsService: PermissionsService = inject(PermissionsService);

    // ACL permissions for the links of the object name
    protected objectLinkPermissions = {
        hostBrowser: false,
        serviceBrowser: false,
        userEdit: false
    };

    // User timezone for timestamps in the event data
    public userTimezone?: string;

    // Ids of the events with an expanded detail row
    public expandedEvents: Set<number> = new Set<number>();

    public readonly route = inject(ActivatedRoute);
    public params: EventlogsIndexParams = getDefaultEventlogsIndexParams();
    public eventlogs?: EventlogsIndex;
    public hideFilter: boolean = true;
    private subscriptions: Subscription = new Subscription();

    public from = formatDate(this.params['filter[from]'], 'yyyy-MM-ddTHH:mm', 'en-US');
    public to = formatDate(this.params['filter[to]'], 'yyyy-MM-ddTHH:mm', 'en-US');

    // Type filter, grouped by category. No type selected = all event types.
    public selectedTypes: string[] = [];
    public typeOptions: SelectItemOptionGroup[] = [];
    // Options of the filter "Object type"
    public objectTypeOptions: SelectKeyValueString[] = [];
    // Request of the last loadEventlogs(), cancelled by the next one so an older response never overwrites a newer one
    private loadSubscription?: Subscription;

    private cdr = inject(ChangeDetectorRef);

    public ngOnInit(): void {
        this.subscriptions.add(combineLatest([
            this.PermissionsService.hasPermissionObservable(['hosts', 'browser']),
            this.PermissionsService.hasPermissionObservable(['services', 'browser']),
            this.PermissionsService.hasPermissionObservable(['users', 'edit'])
        ]).subscribe(([hostBrowser, serviceBrowser, userEdit]) => {
            this.objectLinkPermissions = {hostBrowser, serviceBrowser, userEdit};
            this.cdr.markForCheck();
        }));

        this.subscriptions.add(this.TimezoneService.getTimezoneConfiguration().subscribe(timezone => {
            this.userTimezone = timezone.user_timezone;
            this.cdr.markForCheck();
        }));

        this.subscriptions.add(this.route.queryParams.subscribe(params => {
            this.loadEventlogs();
        }));
    }

    public ngOnDestroy(): void {
        this.subscriptions.unsubscribe();
        this.loadSubscription?.unsubscribe();
    }

    public loadEventlogs() {

        this.params['filter[Eventlogs.type][]'] = this.selectedTypes;

        this.params['filter[from]'] = formatDate(new Date(this.from), 'dd.MM.y HH:mm', 'en-US');
        this.params['filter[to]'] = formatDate(new Date(this.to), 'dd.MM.y HH:mm', 'en-US');

        this.cdr.markForCheck();
        this.loadSubscription?.unsubscribe();
        this.loadSubscription = this.EventlogsService.getIndex(this.params)
            .subscribe((result: EventlogsIndex) => {
                this.eventlogs = result;
                if (this.typeOptions.length === 0) {
                    this.typeOptions = buildEventlogTypeOptions(result.typeCategories ?? {}, result.categoryTranslations ?? {}, result.typeTranslations);
                }
                if (this.objectTypeOptions.length === 0 && result.objectTypes) {
                    this.objectTypeOptions = Object.entries(result.objectTypes)
                        .map(([key, value]): SelectKeyValueString => ({key, value}));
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

    public toggleFilter() {
        this.hideFilter = !this.hideFilter;
    }

    public resetFilter() {
        this.params = getDefaultEventlogsIndexParams();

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

    public onFilterChange(event: Event | MultiSelectChangeEvent) {
        this.params.page = 1;
        this.loadEventlogs();
    }

    public onSortChange(sort: Sort) {
        if (sort.direction) {
            this.params.sort = sort.active;
            this.params.direction = sort.direction;
            this.loadEventlogs();
        }
    }

    public linkFor(type: string) {
        let baseUrl: string = '/eventlogs/listToPdf.pdf?';
        if (type === 'csv') {
            baseUrl = '/eventlogs/listToCsv?';
        }

        let urlParams = {
            'angular': true,
            'sort': this.params.sort,
            'page': this.params.page,
            'direction': this.params.direction,
            'filter[name]': this.params['filter[name]'],
            'filter[user_name]': this.params['filter[user_name]'],
            'filter[Eventlogs.model][]': this.params['filter[Eventlogs.model][]'],
            'filter[Eventlogs.type][]': this.params['filter[Eventlogs.type][]'],
            'filter[from]': formatDate(new Date(this.from), 'dd.MM.y HH:mm', 'en-US'),
            'filter[to]': formatDate(new Date(this.to), 'dd.MM.y HH:mm', 'en-US')
        };

        let stringParams: HttpParams = new HttpParams();

        stringParams = stringParams.appendAll(urlParams);
        return baseUrl + stringParams.toString();

    }

    public onMassActionComplete(success: boolean): void {
    }

}
