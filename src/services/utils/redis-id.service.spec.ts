import { RedisIdService } from './redis-id.service';
import { RedisService } from '../../infra/redis/redis.service';

describe('RedisIdService', () => {
  let counter: number | undefined;
  let service: RedisIdService;

  beforeEach(() => {
    counter = undefined;
    const client = {
      setnx: jest.fn((_key: string, initial: number) => {
        if (counter !== undefined) return Promise.resolve(0);
        counter = initial;
        return Promise.resolve(1);
      }),
      incr: jest.fn(() => Promise.resolve((counter = (counter ?? 0) + 1))),
    };
    service = new RedisIdService({
      getClient: () => client,
    } as unknown as RedisService);
  });

  it('initializes an absent counter before issuing the first number', async () => {
    await service.onModuleInit();
    expect(await service.generate()).toBe(3528);
  });

  it('preserves the existing sequence across startup', async () => {
    counter = 2201;
    await service.onModuleInit();
    expect(await service.generate()).toBe(2202);
  });

  it('does not reset the counter on repeated initialization', async () => {
    await service.onModuleInit();
    await service.generate();
    await service.onModuleInit();
    expect(await service.generate()).toBe(3529);
  });
});
