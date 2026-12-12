
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';
import { Business } from 'src/database/models/business.entity';
import { Posts } from 'src/database/models/post.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Posts, Business]),
  ],
  controllers: [PostsController],
  providers: [PostsService],
  exports: [PostsService],
})
export class PostsModule { }
