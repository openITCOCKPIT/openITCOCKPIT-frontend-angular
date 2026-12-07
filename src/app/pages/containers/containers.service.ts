import { inject, Injectable } from '@angular/core';
import {
    ContainerShowDetailsRootResult,
    ContainerShowDetailsTreeRootResult,
    ContainersIndexNested,
    ContainersLoadContainersByStringParams,
    LoadContainersRoot,
    NodePost
} from './containers.interface';
import { catchError, map, Observable, of } from 'rxjs';
import { SelectKeyValue } from '../../layouts/primeng/select.interface';
import { HttpClient } from '@angular/common/http';
import { PROXY_PATH } from '../../tokens/proxy-path.token';
import { DeleteAllItem } from '../../layouts/coreui/delete-all-modal/delete-all.interface';
import { GenericIdResponse, GenericResponseWrapper, GenericValidationError } from '../../generic-responses';

@Injectable({
    providedIn: 'root'
})
export class ContainersService {
    private readonly http = inject(HttpClient);
    private readonly proxyPath = inject(PROXY_PATH);

    constructor() {
    }


    public loadContainersByString(params: ContainersLoadContainersByStringParams): Observable<SelectKeyValue[]> {
        const proxyPath: string = this.proxyPath;

        return this.http.get<{
            containers: SelectKeyValue[]
        }>(`${proxyPath}/containers/loadContainersForAngular.json?angular=true`, {
            params: params as {}
        }).pipe(
            map(data => {
                return data.containers;
            })
        );
    }


    /**********************
     *    Index action    *
     **********************/
    public loadAllContainers(): Observable<SelectKeyValue[]> {
        const proxyPath: string = this.proxyPath;
        return this.http.get<{ containers: SelectKeyValue[] }>(`${proxyPath}/containers/loadContainers.json`, {
            params: {
                angular: true
            }
        }).pipe(
            map(data => {
                return data.containers;
            })
        )
    }

    /**
     * Only use this method in containers/index !!
     * @param id
     */
    public loadContainersByContainerId(id: number): Observable<ContainersIndexNested[]> {
        const proxyPath: string = this.proxyPath;
        return this.http.get<{
            nest: ContainersIndexNested[]
        }>(`${proxyPath}/containers/loadContainersByContainerId/${id}.json`, {
            params: {
                angular: true
            }
        }).pipe(
            map(data => {
                return data.nest;
            })
        )
    }

    // Generic function for the Delete All Modal
    public delete(item: DeleteAllItem): Observable<Object> {
        const proxyPath = this.proxyPath;
        return this.http.post(`${proxyPath}/containers/delete/${item.id}.json?angular=true`, {});
    }

    /**********************
     *     Add action     *
     **********************/
    public add(node: NodePost): Observable<GenericResponseWrapper> {
        const proxyPath = this.proxyPath;
        return this.http.post<any>(`${proxyPath}/containers/add.json?angular=true`, {Container: node})
            .pipe(
                map(data => {
                    // Return true on 200 Ok
                    return {
                        success: true,
                        data: data as GenericIdResponse
                    };
                }),
                catchError((error: any) => {
                    const err = error.error.error as GenericValidationError;
                    return of({
                        success: false,
                        data: err
                    });
                })
            );
    }

    /**********************
     *    Edit action     *
     **********************/
    public edit(node: NodePost): Observable<GenericResponseWrapper> {
        const proxyPath = this.proxyPath;
        return this.http.post<any>(`${proxyPath}/containers/edit.json?angular=true`, {Container: node})
            .pipe(
                map(data => {
                    // Return true on 200 Ok
                    return {
                        success: true,
                        data: data as GenericIdResponse
                    };
                }),
                catchError((error: any) => {
                    const err = error.error.error as GenericValidationError;
                    return of({
                        success: false,
                        data: err
                    });
                })
            );
    }

    /**********************
     * ShowDetails action *
     **********************/
    public loadShowDetails(id: number): Observable<ContainerShowDetailsRootResult> {
        const proxyPath: string = this.proxyPath;
        return this.http.get<ContainerShowDetailsRootResult>(`${proxyPath}/containers/showDetails/${id}.json`, {
            params: {
                angular: true,
                asTree: false
            }
        }).pipe(
            map(data => {
                return data;
            })
        )
    }

    public loadShowDetailsAsTree(id: number): Observable<ContainerShowDetailsTreeRootResult> {
        const proxyPath: string = this.proxyPath;
        return this.http.get<ContainerShowDetailsTreeRootResult>(`${proxyPath}/containers/showDetails/${id}.json`, {
            params: {
                angular: true,
                asTree: true
            }
        }).pipe(
            map(data => {
                return data;
            })
        )
    }

    public loadContainersByContainerIds(containerIds: number[]): Observable<LoadContainersRoot> {
        const proxyPath: string = this.proxyPath;
        return this.http.get<LoadContainersRoot>(`${proxyPath}/containers/loadContainersByContainerIds.json`, {
            params: {
                'angular': true,
                'containerIds[]': containerIds
            }
        }).pipe(
            map((data: LoadContainersRoot) => {
                return data;
            })
        )
    }

}
