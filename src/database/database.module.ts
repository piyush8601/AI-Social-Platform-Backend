
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { getPostgresConfig } from './postgres/postgres.config';
import { getBullMQConfig } from './bullMQ/bullmq.config';
import { RedisService } from './redis/redis.service';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: getPostgresConfig,
    }),

    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: getBullMQConfig,
    }),
  ],
  providers: [RedisService],
  exports: [RedisService, BullModule],
})
export class DatabaseModule {}
