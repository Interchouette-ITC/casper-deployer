import { TestBed } from '@angular/core/testing';
import { config, ENV_CONFIG } from '@casper-util/config';
import { TOASTER_TOKEN } from '@casper-util/toaster';

import { WatcherService } from './watcher.service';
import { SDK_TOKEN } from '@casper-util/wasm';

jest.mock('casper-rust-wasm-sdk', () => ({
  Subscription: class {
    constructor(
      public target_hash: string,
      public eventHandlerFn: (event: unknown) => void,
    ) {}
  },
}));

describe('WatcherService', () => {
  let service: WatcherService;
  let start: jest.Mock;
  let subscribe: jest.Mock;

  beforeEach(() => {
    start = jest.fn();
    subscribe = jest.fn();
    TestBed.configureTestingModule({
      providers: [
        WatcherService,
        {
          provide: TOASTER_TOKEN,
          useValue: {
            info: jest.fn(),
            error: jest.fn(),
            warning: jest.fn(),
            success: jest.fn(),
            clear: jest.fn(),
          },
        },
        { provide: ENV_CONFIG, useValue: config },
        {
          provide: SDK_TOKEN,
          useValue: {
            watchTransaction: () => ({
              subscribe,
              start,
              stop: jest.fn(),
              unsubscribe: jest.fn(),
            }),
          },
        },
      ],
    });
    service = TestBed.inject(WatcherService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('settles unobserved when start fulfills with an error result', async () => {
    start.mockResolvedValue([{ err: 'Timeout expired', body: null }]);
    const onSettled = jest.fn();
    await service.watchTransaction('abc', 'http://localhost:11101', onSettled);
    expect(onSettled).toHaveBeenCalledTimes(1);
    expect(onSettled).toHaveBeenCalledWith('unobserved');
  });

  it('settles success from a fulfilled start result', async () => {
    start.mockResolvedValue([
      {
        err: null,
        body: {
          transaction_processed: {
            execution_result: { Success: { cost: '1' } },
            block_hash: 'block',
          },
        },
      },
    ]);
    const onSettled = jest.fn();
    await service.watchTransaction('abc', 'http://localhost:11101', onSettled);
    expect(onSettled).toHaveBeenCalledTimes(1);
    expect(onSettled).toHaveBeenCalledWith('success');
  });

  it('does not replace a processed failure with a later start error', async () => {
    subscribe.mockImplementation(
      (
        subscriptions: Array<{ eventHandlerFn: (event: unknown) => void }>,
      ) => {
        subscriptions[0].eventHandlerFn({
          err: null,
          body: {
            transaction_processed: {
              execution_result: { Failure: { error_message: 'boom' } },
              block_hash: 'block',
            },
          },
        });
      },
    );
    start.mockResolvedValue([{ err: 'Timeout expired', body: null }]);
    const onSettled = jest.fn();
    await service.watchTransaction('abc', 'http://localhost:11101', onSettled);
    expect(onSettled).toHaveBeenCalledTimes(1);
    expect(onSettled).toHaveBeenCalledWith('failure');
  });

  it('settles unobserved when start rejects', async () => {
    start.mockRejectedValue(new Error('network'));
    const onSettled = jest.fn();
    await service.watchTransaction('abc', 'http://localhost:11101', onSettled);
    expect(onSettled).toHaveBeenCalledWith('unobserved');
  });
});
