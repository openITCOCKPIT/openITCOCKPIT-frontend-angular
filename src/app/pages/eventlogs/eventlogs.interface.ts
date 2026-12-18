import { PaginateOrScroll } from '../../layouts/coreui/paginator/paginator.interface';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { Container } from '../containers/containers.interface';
import { getUserDate } from '../../services/timezone.service';

export interface EventlogsIndex extends PaginateOrScroll {
    all_events: Eventlog[],
    logTypes: string[]
    typeTranslations: TypeTranslations
    typeIconClasses: TypeIconClasses
    typeCategories: Record<string, string>        // ITC-3897: type => category
    categoryTranslations: Record<string, string>  // ITC-3897: category => label, in display order
    objectTypes: Record<string, string>           // ITC-3897: Eventlogs.model => label
    _csrfToken: string
    scroll: Scroll
}

export interface EventlogsIndexParams {
    angular: true,
    scroll: boolean,
    sort: string,
    page: number,
    direction: 'asc' | 'desc' | '', // asc or desc
    'filter[name]': string,                // Object (host, "host/service", host group, container, user, ...)
    'filter[user_name]': string,           // User who triggered the event
    'filter[Eventlogs.model][]': string[], // Object types
    'filter[Eventlogs.type][]': string[],  // ITC-3897: Selected event types. Empty = all event types.
    'filter[from]': Date | string,
    'filter[to]': Date | string,
}

export function getDefaultEventlogsIndexParams(): EventlogsIndexParams {
    let now: Date = getUserDate();
    return {
        angular: true,
        scroll: true,
        sort: 'Eventlogs.id',
        page: 1,
        direction: 'desc',
        'filter[name]': '',
        'filter[user_name]': '',
        'filter[Eventlogs.model][]': [],
        'filter[Eventlogs.type][]': [],
        'filter[from]': new Date(now.getTime() - (3600 * 24 * 30 * 4 * 1000)),
        'filter[to]': new Date(now.getTime() + (3600 * 24 * 5 * 1000)),
    }
}

// ITC-3897: Event log of one host or service (eventlogs/host/:id, eventlogs/service/:id)
export interface EventlogsObject extends PaginateOrScroll {
    all_events: Eventlog[]
    typeTranslations: TypeTranslations
    typeIconClasses: TypeIconClasses
    typeCategories: Record<string, string>        // type => category, only the types of the object type
    categoryTranslations: Record<string, string>  // category => label, in display order
    _csrfToken: string
}

export interface EventlogsObjectParams {
    angular: true,
    scroll: boolean,
    sort: string,
    page: number,
    direction: 'asc' | 'desc' | '',
    'filter[Eventlogs.type][]': string[],  // Selected event types. Empty = all event types of the object type.
    'filter[from]': Date | string,
    'filter[to]': Date | string,
}

export function getDefaultEventlogsObjectParams(): EventlogsObjectParams {
    let now: Date = getUserDate();
    return {
        angular: true,
        scroll: true,
        sort: 'Eventlogs.id',
        page: 1,
        direction: 'desc',
        'filter[Eventlogs.type][]': [],
        'filter[from]': new Date(now.getTime() - (3600 * 24 * 30 * 4 * 1000)),
        'filter[to]': new Date(now.getTime() + (3600 * 24 * 5 * 1000)),
    }
}

export interface Eventlog {
    id: number
    model: string
    type: string
    object_id: number
    name: string
    user_id: number | null
    user_name: string | null
    user_email: string | null
    user_exists: boolean
    // Shape depends on the type, validated with zod (see eventlog-data.schemas.ts)
    data: unknown
    created: string
    containers: EventlogContainer[]
    time: string
    recordExists: boolean
    // ITC-3897: User may edit the object (write rights on the containers of the event), used for links to users/edit
    allow_edit: boolean
}

export interface EventlogContainer extends Container {
    _joinData: EventlogContainerJoinData
}

export interface EventlogContainerJoinData {
    id: number
    eventlog_id: number
    container_id: number
}

export interface TypeTranslations {
    [key: string]: string;
}

export interface TypeIconClasses {
    [key: string]: {
        icon: IconProp;
        iconPdf: string;
        className: string;
    }
}

export interface Scroll {
    page: number
    limit: number
    offset: number
    hasPrevPage: boolean
    prevPage: number
    nextPage: number
    current: number
    hasNextPage: boolean
}



