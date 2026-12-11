/*
 * Copyright (C) <2015-present>  <it-novum GmbH>
 *
 * This file is dual licensed
 *
 * 1.
 *     This program is free software: you can redistribute it and/or modify
 *     it under the terms of the GNU General Public License as published by
 *     the Free Software Foundation, version 3 of the License.
 *
 *     This program is distributed in the hope that it will be useful,
 *     but WITHOUT ANY WARRANTY; without even the implied warranty of
 *     MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 *     GNU General Public License for more details.
 *
 *     You should have received a copy of the GNU General Public License
 *     along with this program.  If not, see <http://www.gnu.org/licenses/>.
 *
 * 2.
 *     If you purchased an openITCOCKPIT Enterprise Edition you can use this file
 *     under the terms of the openITCOCKPIT Enterprise Edition license agreement.
 *     License agreement and license key will be shipped with the order
 *     confirmation.
 */

import { inject, Injectable } from '@angular/core';
import { HttpClient } from "@angular/common/http";
import { PROXY_PATH } from "../tokens/proxy-path.token";
import { Permission } from './permission.type';

import { BehaviorSubject, filter, map, Observable, switchMap, take } from "rxjs";
import { AuthService } from "../auth/auth.service";

@Injectable({
    providedIn: 'root'
})
export class PermissionsService {
    private readonly http = inject(HttpClient);
    private readonly authService = inject(AuthService);
    private readonly proxyPath = inject(PROXY_PATH);

    private readonly permissions$$ = new BehaviorSubject<Permission>({});
    public readonly permissions$ = this.permissions$$.asObservable();

    private readonly modules$$ = new BehaviorSubject<string[]>([]);
    public readonly modules$ = this.modules$$.asObservable();

    public permissions: any = {};
    public modules: any = {};

    /**
     * Cache for the observables returned by hasPermissionObservable() and hasModuleObservable().
     *
     * Why is this required?
     * Both methods are used directly inside of templates like
     * `@if (PermissionsService.hasPermissionObservable(['hosts', 'browser']) | async)`.
     * Angular calls such expressions on *every* change detection run. Without this cache a new
     * Observable instance gets created on each run, the async pipe detects a new reference
     * (`obj !== this._obj`), unsubscribes and subscribes again. Because the source is a
     * BehaviorSubject the new subscription emits synchronously, which calls
     * `ChangeDetectorRef.markForCheck()` again -> the application marks itself dirty during
     * change detection and runs up to MAXIMUM_REFRESH_RERUNS (10) full passes per tick.
     * Inside of `@for` loops this happens once per row and per permission check, which brings
     * the browser to its knees on pages with a few hundred rows.
     *
     * Returning the same Observable instance for the same permission makes the async pipe a no-op
     * after the first subscription.
     */
    private readonly permissionObservables = new Map<string, Observable<boolean>>();
    private readonly moduleObservables = new Map<string, Observable<boolean>>();

    public constructor() {
        this.loadPermissions();
    }

    public checkPermission(checkChunks: string | string[], againstPermissions: Permission): boolean {
        let _chunks: string[] = [];

        if (!Array.isArray(checkChunks)) {
            _chunks = checkChunks.toLowerCase().split('.');
        } else {
            _chunks = checkChunks
            _chunks = checkChunks.map(chunk => chunk.toLowerCase());
        }

        const result = _chunks.reduce<any>((acc, chunk) => {
            return acc[chunk] || {};
        }, againstPermissions);


        return result === _chunks[_chunks.length - 1];
    }

    public loadPermissions(): void {
        const proxyPath = this.proxyPath;

        this.authService.authenticated$.pipe(
            filter(authenticated => authenticated),
            take(1),
            switchMap(() => this.http.get<{
                permissions: Permission,
                modules: string[]
            }>(`${proxyPath}/users/getUserPermissions.json`))
        ).subscribe({
            next: ({permissions, modules}) => {
                this.permissions$$.next(permissions);
                this.modules$$.next(modules);
            }
        });
    }


    // USE this method for Components and Services
    public hasPermissionObservable(checkChunks: string | string[]): Observable<boolean> {
        const chunks: string[] = Array.isArray(checkChunks) ? checkChunks : checkChunks.split('.');

        // The key must keep the chunk boundaries, ["a.b"] and ["a", "b"] are not the same permission
        const key = JSON.stringify(chunks);

        let observable = this.permissionObservables.get(key);
        if (observable === undefined) {
            observable = this.permissions$$.asObservable().pipe(
                filter(permissions => {
                    return Object.keys(permissions).length > 0
                }),
                map(permissions => this.checkPermission(chunks, permissions)),
                take(1) // Ensure the observable completes after emitting the first value
            );
            this.permissionObservables.set(key, observable);
        }

        return observable;
    }

    // USE this method for Components and Services
    public hasModuleObservable(module: string): Observable<boolean> {
        let observable = this.moduleObservables.get(module);
        if (observable === undefined) {
            observable = this.modules$$.asObservable().pipe(
                filter(modules => modules.length > 0),
                map(modules => modules.includes(module)),
                take(1) // Ensure the observable completes after emitting the first value
            );
            this.moduleObservables.set(module, observable);
        }

        return observable;
    }

}
