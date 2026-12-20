import { TestBed } from '@angular/core/testing';
import { AnalyticsService } from './analytics.service';

const CONSENT_STORAGE_KEY = 'casper-deployer.analytics.consent';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let hostSpy: jest.SpyInstance;

  beforeEach(() => {
    localStorage.clear();
    hostSpy = jest
      .spyOn(
        AnalyticsService.prototype as unknown as {
          isProductionHost: () => boolean;
        },
        'isProductionHost',
      )
      .mockReturnValue(true);
    TestBed.configureTestingModule({});
    service = TestBed.inject(AnalyticsService);
    service.init();
  });

  afterEach(() => {
    hostSpy.mockRestore();
    localStorage.clear();
    document.head
      .querySelectorAll('script[src*="googletagmanager.com/gtag/js"]')
      .forEach((script) => script.remove());
    TestBed.resetTestingModule();
  });

  it('resets consent when another document clears storage', () => {
    const seen: Array<'granted' | 'denied' | null> = [];
    service.grantAnalytics();
    service.onConsentChange((choice) => seen.push(choice));

    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: null }));

    expect(service.needsBanner()).toBe(true);
    expect(seen).toEqual([null]);
  });

  it('ignores storage events for unrelated keys', () => {
    const seen: Array<'granted' | 'denied' | null> = [];
    service.grantAnalytics();
    service.onConsentChange((choice) => seen.push(choice));

    window.dispatchEvent(new StorageEvent('storage', { key: 'other' }));

    expect(service.needsBanner()).toBe(false);
    expect(seen).toEqual([]);
  });

  it('applies a consent key change from another document', () => {
    const seen: Array<'granted' | 'denied' | null> = [];
    service.grantAnalytics();
    service.onConsentChange((choice) => seen.push(choice));

    localStorage.setItem(CONSENT_STORAGE_KEY, 'denied');
    window.dispatchEvent(
      new StorageEvent('storage', { key: CONSENT_STORAGE_KEY }),
    );

    expect(service.needsBanner()).toBe(false);
    expect(seen).toEqual(['denied']);
  });
});
