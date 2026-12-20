import {
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';
import {
  enableProdMode,
  EnvironmentProviders,
  importProvidersFrom,
  Provider,
  provideZoneChangeDetection,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { config, ENV_CONFIG } from '@casper-util/config';
import { WasmModule } from '@casper-util/wasm';
import { DEPLOYER_ANALYTICS } from '@casper-deployer/deployer';
import { AppComponent } from './app/app.component';
import { AnalyticsService } from './app/analytics.service';
import { environment } from './environments/environment';
import { Toaster, TOASTER_TOKEN } from '@casper-util/toaster';
declare const toastr: Toaster;

if (environment.production) {
  enableProdMode();
}

const providers: Array<Provider | EnvironmentProviders> = [
  importProvidersFrom([WasmModule]),
  provideHttpClient(withXhr(), withInterceptorsFromDi()),
];

providers.push({ provide: ENV_CONFIG, useValue: config });

providers.push({ provide: TOASTER_TOKEN, useValue: toastr });

providers.push({ provide: DEPLOYER_ANALYTICS, useExisting: AnalyticsService });

bootstrapApplication(AppComponent, {
  providers: [provideZoneChangeDetection(), ...providers],
})
  .then(() => {
    //
  })
  .catch(() => {
    //
  });
