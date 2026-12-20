import {
  analyticsChainName,
  analyticsFromTransactionJson,
} from './analytics.token';

describe('analytics token helpers', () => {
  it('maps chain names to privacy-safe labels', () => {
    expect(analyticsChainName('casper')).toBe('mainnet');
    expect(analyticsChainName('casper-test')).toBe('testnet');
    expect(analyticsChainName('casper-net-1')).toBe('other');
  });

  it('reads chain and wasm from a submitted session transaction', () => {
    expect(
      analyticsFromTransactionJson({
        Version1: {
          payload: {
            chain_name: 'casper-test',
            fields: {
              target: {
                Session: {
                  is_install_upgrade: true,
                  module_bytes: '0061736d',
                },
              },
            },
          },
        },
      }),
    ).toEqual({
      chain_name: 'testnet',
      kind: 'deploy',
      has_wasm: true,
    });
  });

  it('does not treat transfer arg bytes as wasm', () => {
    expect(
      analyticsFromTransactionJson({
        Version1: {
          payload: {
            chain_name: 'casper',
            fields: {
              args: {
                Named: [['amount', { bytes: '0400f90295' }]],
              },
              target: 'Native',
            },
          },
        },
      }),
    ).toEqual({
      chain_name: 'mainnet',
      kind: 'transaction',
      has_wasm: false,
    });
  });
});
