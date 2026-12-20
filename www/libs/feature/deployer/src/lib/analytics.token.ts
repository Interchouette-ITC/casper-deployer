import { InjectionToken } from '@angular/core';

export type AnalyticsParams = Record<string, string | number | boolean>;

export interface DeployerAnalytics {
  track(event: string, params?: AnalyticsParams): void;
}

export const DEPLOYER_ANALYTICS = new InjectionToken<DeployerAnalytics>(
  'deployer.analytics',
);

export type DeployAnalyticsParams = {
  chain_name: 'mainnet' | 'testnet' | 'other';
  kind: 'deploy' | 'transaction';
  has_wasm: boolean;
};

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

/** Privacy-safe deploy labels from a submitted transaction JSON object. */
export function analyticsFromTransactionJson(
  json: unknown,
): DeployAnalyticsParams {
  const payload = transactionPayload(json);
  const hasWasm = transactionHasWasm(payload);
  return {
    chain_name: analyticsChainName(
      typeof payload?.chain_name === 'string' ? payload.chain_name : undefined,
    ),
    kind: hasWasm ? 'deploy' : 'transaction',
    has_wasm: hasWasm,
  };
}

function transactionPayload(
  json: unknown,
): { chain_name?: unknown; fields?: { target?: unknown } } | undefined {
  if (!json || typeof json !== 'object') {
    return undefined;
  }
  const root = json as Record<string, unknown>;
  const versioned = root['Version1'];
  if (versioned && typeof versioned === 'object') {
    const payload = (versioned as Record<string, unknown>)['payload'];
    if (payload && typeof payload === 'object') {
      return payload as { chain_name?: unknown; fields?: { target?: unknown } };
    }
  }
  if (root['payload'] && typeof root['payload'] === 'object') {
    return root['payload'] as {
      chain_name?: unknown;
      fields?: { target?: unknown };
    };
  }
  return undefined;
}

function transactionHasWasm(
  payload: { fields?: { target?: unknown } } | undefined,
): boolean {
  const target = payload?.fields?.target;
  if (!target || typeof target !== 'object') {
    return false;
  }
  const session = (target as Record<string, unknown>)['Session'];
  if (!session || typeof session !== 'object') {
    return false;
  }
  const bytes = (session as Record<string, unknown>)['module_bytes'];
  if (typeof bytes === 'string') {
    return bytes.length > 0;
  }
  return Array.isArray(bytes) && bytes.length > 0;
}
