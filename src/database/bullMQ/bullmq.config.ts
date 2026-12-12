
import { ConfigService } from '@nestjs/config';
import { getRedisConfig } from '../redis/redis.config';

export const getBullMQConfig = (config: ConfigService) => ({
  connection: getRedisConfig(config),
  prefix: 'social-ai',
});
