import { provideZoneChangeDetection } from "@angular/core";
/// <reference types="@angular/localize" />

import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';


// eventCoalescing: Run only one change detection per DOM event instead of one per event listener.
// Every <c-modal> registers a (document:keydown) listener (even if hidden), so without coalescing every
// key press triggers one full change detection run per modal on the page (e.g. ~10x on hosts/services index).
bootstrapApplication(AppComponent, {...appConfig, providers: [provideZoneChangeDetection({eventCoalescing: true}), ...appConfig.providers]})
    .catch((err) => console.error(err));
