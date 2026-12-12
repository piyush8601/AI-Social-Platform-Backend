import {
    Injectable,
    OnModuleDestroy,
    OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { getRedisConfig } from './redis.config';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
    private client: Redis;

    constructor(private readonly configService: ConfigService) { }

    async onModuleInit() {
        this.client = new Redis(getRedisConfig(this.configService));

        await this.client.ping();
        console.log('Redis connected successfully');
    }

    getClient(): Redis {
        return this.client;
    }

    async onModuleDestroy() {
        if (this.client) {
            await this.client.quit();
        }
    }
}
