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
import { combineLatest, debounceTime, Subject, Subscription } from 'rxjs';
import { PaginatorChangeEvent } from '../../../layouts/coreui/paginator/paginator.interface';
import { Eventlog, EventlogsIndex, EventlogsIndexParams, getDefaultEventlogsIndexParams } from '../eventlogs.interface';
import { PermissionsService } from '../../../permissions/permissions.service';
import { EventlogsService } from '../eventlogs.service';
import { HttpParams } from '@angular/common/http';
import { IndexPage } from '../../../pages.interface';
import { EventlogDataSummaryComponent } from '../eventlog-data/eventlog-data-summary.component';
import { EventlogDataDetailsComponent } from '../eventlog-data/eventlog-data-details.component';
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

    // ITC-3897: ACL permissions for the links of the object name
    private objectLinkPermissions = {
        hostBrowser: false,
        serviceBrowser: false,
        userEdit: false,
        hostgroupExtended: false,
        containerDetails: false,
        satelliteEdit: false
    };

    // ITC-3897: User timezone for timestamps in the event data
    public userTimezone?: string;

    // ITC-3897: Ids of the events with an expanded detail row
    public expandedEvents: Set<number> = new Set<number>();

    public readonly route = inject(ActivatedRoute);
    public params: EventlogsIndexParams = getDefaultEventlogsIndexParams();
    public eventlogs?: EventlogsIndex;
    public hideFilter: boolean = true;
    private subscriptions: Subscription = new Subscription();

    public from = formatDate(this.params['filter[from]'], 'yyyy-MM-ddTHH:mm', 'en-US');
    public to = formatDate(this.params['filter[to]'], 'yyyy-MM-ddTHH:mm', 'en-US');

    // ITC-3897: Type filter, grouped by category. No type selected = all event types.
    public selectedTypes: string[] = [];
    public typeOptions: SelectItemOptionGroup[] = [];
    private typeCategories: Record<string, string> = {};
    // ITC-3897: Options of the filter "Object type"
    public objectTypeOptions: SelectKeyValueString[] = [];
    // ITC-3897: Both multi selects emit on every click (and null when cleared via the X), so reload debounced
    private readonly selectFilterChange$ = new Subject<void>();
    private lastSelectFilterKey: string = '';
    // ITC-3897: Request of the last loadEventlogs(), cancelled by the next one so an older response never overwrites a newer one
    private loadSubscription?: Subscription;

    private cdr = inject(ChangeDetectorRef);

    public ngOnInit(): void {
        this.subscriptions.add(combineLatest([
            this.PermissionsService.hasPermissionObservable(['hosts', 'browser']),
            this.PermissionsService.hasPermissionObservable(['services', 'browser']),
            this.PermissionsService.hasPermissionObservable(['users', 'edit']),
            this.PermissionsService.hasPermissionObservable(['hostgroups', 'extended']),
            this.PermissionsService.hasPermissionObservable(['containers', 'showDetails']),
            this.PermissionsService.hasPermissionObservable(['distributemodule', 'satellites', 'edit'])
        ]).subscribe(([hostBrowser, serviceBrowser, userEdit, hostgroupExtended, containerDetails, satelliteEdit]) => {
            this.objectLinkPermissions = {hostBrowser, serviceBrowser, userEdit, hostgroupExtended, containerDetails, satelliteEdit};
            this.cdr.markForCheck();
        }));

        this.subscriptions.add(this.TimezoneService.getTimezoneConfiguration().subscribe(timezone => {
            this.userTimezone = timezone.user_timezone;
            this.cdr.markForCheck();
        }));

        this.subscriptions.add(this.selectFilterChange$.pipe(debounceTime(500)).subscribe(() => {
            if (this.getSelectFilterKey() === this.lastSelectFilterKey) {
                return;
            }
            this.params.page = 1;
            this.loadEventlogs();
        }));

        this.subscriptions.add(this.route.queryParams.subscribe(params => {
            // Here, params is an object containing the current query parameters.
            // You can do something with these parameters here.
            this.loadEventlogs();
        }));
    }

    public ngOnDestroy(): void {
        this.subscriptions.unsubscribe();
        this.loadSubscription?.unsubscribe();
    }

    public loadEventlogs() {

        const {types, categories} = this.getTypeParams();
        this.params['types[]'] = types;
        this.params['categories[]'] = categories;
        this.lastSelectFilterKey = this.getSelectFilterKey();

        this.params['filter[from]'] = formatDate(new Date(this.from), 'dd.MM.y HH:mm', 'en-US');
        this.params['filter[to]'] = formatDate(new Date(this.to), 'dd.MM.y HH:mm', 'en-US');

        this.cdr.markForCheck();
        this.loadSubscription?.unsubscribe();
        this.loadSubscription = this.EventlogsService.getIndex(this.params)
            .subscribe((result: EventlogsIndex) => {
                this.eventlogs = result;
                if (this.typeOptions.length === 0) {
                    this.buildTypeOptions(result);
                }
                if (this.objectTypeOptions.length === 0 && result.objectTypes) {
                    this.objectTypeOptions = Object.entries(result.objectTypes)
                        .map(([key, value]): SelectKeyValueString => ({key, value}));
                }
                this.cdr.markForCheck();
            });
    }

    /**
     * ITC-3897
     * Link to the object of the event, or null if the object does not exist (anymore)
     * or the user has no permission to open it.
     */
    public getObjectLink(event: Eventlog): (string | number)[] | null {
        if (!event.recordExists) {
            return null;
        }

        switch (event.model) {
            case 'Host':
                return this.objectLinkPermissions.hostBrowser ? ['/', 'hosts', 'browser', event.object_id] : null;
            case 'Service':
                return this.objectLinkPermissions.serviceBrowser ? ['/', 'services', 'browser', event.object_id] : null;
            case 'User':
                return this.objectLinkPermissions.userEdit && event.allow_edit ? ['/', 'users', 'edit', event.object_id] : null;
            case 'Hostgroup':
                return this.objectLinkPermissions.hostgroupExtended ? ['/', 'hostgroups', 'extended', event.object_id] : null;
            case 'Container':
                return this.objectLinkPermissions.containerDetails ? ['/', 'containers', 'showDetails', event.object_id] : null;
            case 'Satellite':
                // The satellite edit page needs write permissions to the container of the satellite
                return this.objectLinkPermissions.satelliteEdit && event.allow_edit ? ['/', 'distribute_module', 'satellites', 'edit', event.object_id] : null;
            default:
                return null;
        }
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

    /**
     * ITC-3897
     * Options of the type filter: one group per category (in the order of the backend), types sorted by label.
     * Clicking on a group label selects all types of the category.
     */
    private buildTypeOptions(result: EventlogsIndex): void {
        this.typeCategories = result.typeCategories ?? {};
        const categoryTranslations = result.categoryTranslations ?? {};

        const groups: Record<string, SelectItemOptionGroup> = {};
        for (const category of Object.keys(categoryTranslations)) {
            groups[category] = {label: categoryTranslations[category], value: category, items: []};
        }
        for (const [type, category] of Object.entries(this.typeCategories)) {
            if (!groups[category]) {
                groups[category] = {label: category, value: category, items: []};
            }
            groups[category].items.push({
                value: type,
                label: result.typeTranslations[type] ?? type
            });
        }

        this.typeOptions = Object.values(groups)
            .filter(group => group.items.length > 0)
            .map(group => {
                group.items.sort((a, b) => String(a.label).localeCompare(String(b.label)));
                return group;
            });
    }

    /**
     * ITC-3897
     * Completely selected categories go to categories[], the other selected types to types[].
     * Nothing selected = both empty = all event types.
     */
    private getTypeParams(): { types: string[], categories: string[] } {
        const types: string[] = [];
        const categories: string[] = [];

        for (const group of this.typeOptions) {
            const groupTypes = group.items.map(item => item.value as string);
            const selected = groupTypes.filter(type => this.selectedTypes.includes(type));
            if (selected.length === 0) {
                continue;
            }
            if (selected.length === groupTypes.length) {
                categories.push(group.value);
            } else {
                types.push(...selected);
            }
        }

        return {types, categories};
    }

    /**
     * ITC-3897
     * Current selection of the type and object type filters, to skip reloads if nothing has changed
     */
    private getSelectFilterKey(): string {
        const {types, categories} = this.getTypeParams();
        return JSON.stringify([types, categories, this.params['filter[Eventlogs.model][]']]);
    }

    // ITC-3897: Callback of the type filter. The X of the multi select sets null.
    public onTypeFilterChange(selected: string[] | null): void {
        this.selectedTypes = selected ?? [];
        this.selectFilterChange$.next();
    }

    // ITC-3897: Callback of the object type filter. The X of the multi select sets null.
    public onObjectTypeFilterChange(selected: string[] | null): void {
        this.params['filter[Eventlogs.model][]'] = selected ?? [];
        this.selectFilterChange$.next();
    }

    public resetFilter() {
        this.params = getDefaultEventlogsIndexParams();

        this.from = formatDate(this.params['filter[from]'], 'yyyy-MM-ddTHH:mm', 'en-US');
        this.to = formatDate(this.params['filter[to]'], 'yyyy-MM-ddTHH:mm', 'en-US');

        this.selectedTypes = [];
        this.loadEventlogs();
    }

    // Callback for Paginator or Scroll Index Component
    public onPaginatorChange(change: PaginatorChangeEvent): void {
        this.params.page = change.page;
        this.params.scroll = change.scroll;
        this.loadEventlogs();
    }


    // Callback when a filter has changed
    public onFilterChange(event: Event) {
        this.params.page = 1;
        this.loadEventlogs();
    }

    // Callback when sort has changed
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
            'types[]': this.params['types[]'],
            'categories[]': this.params['categories[]'],
            'filter[name]': this.params['filter[name]'],
            'filter[user_name]': this.params['filter[user_name]'],
            'filter[user_email]': this.params['filter[user_email]'],
            'filter[Eventlogs.model][]': this.params['filter[Eventlogs.model][]'],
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
