import { InjectionToken } from '@angular/core';

export type AnalyticsParams = Record<string, string | number | boolean>;

export interface DeployerAnalytics {
  track(event: string, params?: AnalyticsParams): void;
}

export const DEPLOYER_ANALYTICS = new InjectionToken<DeployerAnalytics>(
  'deployer.analytics',
);

/** Map a Casper chain name to a privacy-safe analytics label. */
export function analyticsChainName(
  chainName?: string,
): 'mainnet' | 'testnet' | 'other' {
  if (chainName === 'casper') {
    return 'mainnet';
  }
  if (chainName === 'casper-test') {
    return 'testnet';
  }
  return 'other';
}
