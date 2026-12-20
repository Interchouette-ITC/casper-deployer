import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { AnalyticsParams, DeployerAnalytics } from '@casper-deployer/deployer';

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_MEASUREMENT_ID = 'G-6SM101L077';
const GA_HOST = 'casper-deployer.interchouette.net';
const CONSENT_STORAGE_KEY = 'casper-deployer.analytics.consent';
const GTAG_SRC = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
const CONSENT_DENIED = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  wait_for_update: 500,
} as const;
const ALLOWED_PARAMS = new Set([
  'result',
  'chain_name',
  'kind',
  'has_wasm',
  'tool',
  'page_path',
  'page_title',
]);

@Injectable({ providedIn: 'root' })
export class AnalyticsService implements DeployerAnalytics {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly doc = inject(DOCUMENT);
  private booted = false;
  private readonly consentListeners = new Set<
    (choice: 'granted' | 'denied' | null) => void
  >();
  private storageBound = false;

  /** Load GA4 on the production host with Consent Mode v2 defaults. */
  init(): void {
    if (!isPlatformBrowser(this.platformId) || !this.isProductionHost()) {
      return;
    }
    if (this.booted) {
      return;
    }
    this.booted = true;
    this.installStub();
    window.gtag?.('consent', 'default', { ...CONSENT_DENIED });
    this.applySavedConsent();
    this.listenForConsentStorage();
    this.ensureScript();
    window.gtag?.('js', new Date());
    window.gtag?.('config', GA_MEASUREMENT_ID, { send_page_view: false });
    this.track('page_view', {
      page_path: '/',
      page_title: this.doc.title,
    });
  }

  needsBanner(): boolean {
    return (
      isPlatformBrowser(this.platformId) &&
      this.isProductionHost() &&
      this.readConsent() === null
    );
  }

  grantAnalytics(): void {
    this.persistConsent('granted');
    this.updateConsent('granted');
    this.notifyConsent('granted');
  }

  denyAnalytics(): void {
    this.persistConsent('denied');
    this.updateConsent('denied');
    this.notifyConsent('denied');
  }

  onConsentChange(
    listener: (choice: 'granted' | 'denied' | null) => void,
  ): () => void {
    this.consentListeners.add(listener);
    return () => this.consentListeners.delete(listener);
  }

  track(event: string, params?: AnalyticsParams): void {
    if (!this.booted || typeof window.gtag !== 'function') {
      return;
    }
    window.gtag('event', event, this.sanitize(params));
  }

  private sanitize(params?: AnalyticsParams): AnalyticsParams {
    const payload: AnalyticsParams = {};
    if (!params) {
      return payload;
    }
    for (const [key, value] of Object.entries(params)) {
      if (ALLOWED_PARAMS.has(key)) {
        payload[key] = value;
      }
    }
    return payload;
  }

  private applySavedConsent(): void {
    const stored = this.readConsent();
    if (stored) {
      this.updateConsent(stored);
    }
  }

  private listenForConsentStorage(): void {
    const win = this.doc.defaultView;
    if (!win || this.storageBound) {
      return;
    }
    this.storageBound = true;
    win.addEventListener('storage', (event: StorageEvent) => {
      if (event.key !== null && event.key !== CONSENT_STORAGE_KEY) {
        return;
      }
      const stored = this.readConsent();
      if (stored) {
        this.updateConsent(stored);
      } else {
        this.updateConsent('denied');
      }
      this.notifyConsent(stored);
    });
  }

  private notifyConsent(choice: 'granted' | 'denied' | null): void {
    for (const listener of this.consentListeners) {
      listener(choice);
    }
  }

  private updateConsent(analyticsStorage: 'granted' | 'denied'): void {
    if (typeof window.gtag !== 'function') {
      return;
    }
    window.gtag('consent', 'update', { analytics_storage: analyticsStorage });
  }

  private persistConsent(value: 'granted' | 'denied'): void {
    try {
      this.doc.defaultView?.localStorage.setItem(CONSENT_STORAGE_KEY, value);
    } catch {
      /* private mode */
    }
  }

  private readConsent(): 'granted' | 'denied' | null {
    try {
      const raw =
        this.doc.defaultView?.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (raw === 'granted' || raw === 'denied') {
        return raw;
      }
    } catch {
      /* private mode */
    }
    return null;
  }

  private installStub(): void {
    window.dataLayer = window.dataLayer ?? [];
    if (typeof window.gtag === 'function') {
      return;
    }
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
  }

  private ensureScript(): void {
    if (this.doc.head.querySelector(`script[src="${GTAG_SRC}"]`)) {
      return;
    }
    const script = this.doc.createElement('script');
    script.async = true;
    script.src = GTAG_SRC;
    this.doc.head.appendChild(script);
  }

  private isProductionHost(): boolean {
    return this.doc.defaultView?.location.hostname === GA_HOST;
  }
}
