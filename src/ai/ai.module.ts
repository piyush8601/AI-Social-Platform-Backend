import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiClientService } from './ai-client.service';
import { AiClaimValidationService } from './claim-validation.service';
import { Business } from '../database/models/business.entity';
import { PostsModule } from 'src/modules/posts/posts.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Business]),
        PostsModule,
    ],
    controllers: [AiController],
    providers: [
        AiService,
        AiClientService,
        AiClaimValidationService,
    ],
})
export class AiModule { }
