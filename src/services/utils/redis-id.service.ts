import { Injectable, OnModuleInit } from '@nestjs/common';
import { RedisService } from '../../infra/redis/redis.service';

@Injectable()
export class RedisIdService implements OnModuleInit {
  private readonly KEY = 'rec:id';
  private readonly Initial = 3527;

  constructor(private readonly redisService: RedisService) {}

  async onModuleInit() {
    const redis = this.redisService.getClient();

    await redis.setnx(this.KEY, this.Initial);
  }

  async generate(): Promise<number> {
    const redis = this.redisService.getClient();
    return redis.incr(this.KEY);
  }
}
