import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { join } from 'node:path';

function getDatabaseUrl(config: ConfigService): string {
  const databaseUrl = config.getOrThrow<string>('DATABASE_URL');
  const parsedUrl = new URL(databaseUrl);
  const sslMode = parsedUrl.searchParams.get('sslmode')?.toLowerCase();

  if (sslMode && ['prefer', 'require', 'verify-ca'].includes(sslMode)) {
    parsedUrl.searchParams.set('sslmode', 'verify-full');
  }

  return parsedUrl.toString();
}

export const getPostgresConfig = (config: ConfigService): TypeOrmModuleOptions => ({
  type: 'postgres',
  url: getDatabaseUrl(config),

  entities: [join(__dirname, '..', 'models', '*.entity{.ts,.js}')],
  synchronize: config.get('NODE_ENV') === 'development',
  logging: config.get('NODE_ENV') === 'development',
  retryAttempts: 5,
  retryDelay: 3000,
});
