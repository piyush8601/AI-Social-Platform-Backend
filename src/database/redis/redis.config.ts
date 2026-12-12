import { ConfigService } from '@nestjs/config';

export const getRedisConfig = (config: ConfigService) => {
  const redisUrl = new URL(config.getOrThrow<string>('REDIS_URL'));
  const protocol = redisUrl.protocol.toLowerCase();

  if (protocol !== 'redis:' && protocol !== 'rediss:') {
    throw new Error('REDIS_URL must use redis:// or rediss://');
  }

  const databasePath = redisUrl.pathname.replace(/^\//, '');
  const database = databasePath ? Number(databasePath) : 0;
  if (!Number.isInteger(database) || database < 0) {
    throw new Error('REDIS_URL database path must be a non-negative integer');
  }

  return {
    host: redisUrl.hostname,
    port: redisUrl.port ? Number(redisUrl.port) : 6379,
    username: redisUrl.username ? decodeURIComponent(redisUrl.username) : undefined,
    password: redisUrl.password ? decodeURIComponent(redisUrl.password) : undefined,
    db: database,
    ...(protocol === 'rediss:' ? { tls: {} } : {}),
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
  };
};
