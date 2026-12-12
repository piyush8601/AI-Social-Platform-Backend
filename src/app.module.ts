
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { UsersModule } from './modules/users/users.module';
import { BusinessesModule } from './modules/businesses/businesses.module';
import { PostsModule } from './modules/posts/posts.module';
import { ApprovalsModule } from './modules/approvals/approvals.module';
import { PublishingModule } from './modules/publishing/publishing.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { AiModule } from './ai/ai.module';
import { AppController } from './app.controller';
import * as Joi from 'joi';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: process.env.NODE_ENV === 'production' ? [] : '.env',
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'production', 'test')
          .default('development'),
        PORT: Joi.number().port().default(3000),
        FRONTEND_URL: Joi.string().uri().default('http://localhost:5173'),
        DATABASE_HOST: Joi.string().required(),
        DATABASE_PORT: Joi.number().port().default(5432),
        DATABASE_USER: Joi.string().required(),
        DATABASE_PASSWORD: Joi.string().allow('').required(),
        DATABASE_NAME: Joi.string().required(),
        REDIS_HOST: Joi.string().default('localhost'),
        REDIS_PORT: Joi.number().port().default(6379),
        REDIS_PASSWORD: Joi.string().allow('').optional(),
        JWT_SECRET: Joi.string().min(32).required(),
        AI_PROVIDER: Joi.string().default('groq'),
        AI_BASE_URL: Joi.string().uri().required(),
        AI_API_KEY: Joi.string().min(1).required(),
        AI_MODEL: Joi.string().default('llama-3.3-70b-versatile'),
        AI_TEMPERATURE: Joi.number().min(0).max(2).default(0.7),
        AI_MAX_TOKENS: Joi.number().integer().min(1).default(1500),
        AI_TIMEOUT: Joi.number().integer().min(1000).default(30000),
      }),
    }),

    DatabaseModule,
    UsersModule,
    BusinessesModule,
    PostsModule,
    ApprovalsModule,
    PublishingModule,
    DashboardModule,
    AiModule,
  ],
  providers: [],
  controllers: [AppController],
})
export class AppModule { }
