import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { DataSource } from 'typeorm';
import { RedisService } from './database/redis/redis.service';

const HEALTH_CHECK_TIMEOUT_MS = 1500;

interface DependencyCheck {
    status: 'up' | 'down';
    responseTimeMs: number;
    error?: string;
}

@Controller('app')
export class AppController {
    constructor(
        private readonly dataSource: DataSource,
        private readonly redisService: RedisService,
    ) { }

    @Get('health')
    async healthCheck(@Res({ passthrough: true }) response: Response) {
        const [postgres, redis] = await Promise.all([
            this.checkDependency(() => this.dataSource.query('SELECT 1')),
            this.checkDependency(async () => {
                const result = await this.redisService.getClient().ping();
                if (result !== 'PONG') {
                    throw new Error('Unexpected Redis ping response');
                }
            }),
        ]);

        const healthy = postgres.status === 'up' && redis.status === 'up';
        response.status(healthy ? 200 : 503);

        return {
            status: healthy ? 'ok' : 'error',
            timestamp: new Date().toISOString(),
            services: {
                postgres,
                redis,
            },
        };
    }

    private async checkDependency(
        check: () => Promise<unknown>,
    ): Promise<DependencyCheck> {
        const startedAt = Date.now();
        let timeout: ReturnType<typeof setTimeout> | undefined;

        try {
            await Promise.race([
                check(),
                new Promise<never>((_, reject) => {
                    timeout = setTimeout(
                        () => reject(new Error('Health check timed out')),
                        HEALTH_CHECK_TIMEOUT_MS,
                    );
                }),
            ]);

            return {
                status: 'up',
                responseTimeMs: Date.now() - startedAt,
            };
        } catch (error) {
            const timedOut = error instanceof Error && error.message === 'Health check timed out';
            return {
                status: 'down',
                responseTimeMs: Date.now() - startedAt,
                error: timedOut ? 'Health check timed out' : 'Connection check failed',
            };
        } finally {
            if (timeout) clearTimeout(timeout);
        }
    }
}
