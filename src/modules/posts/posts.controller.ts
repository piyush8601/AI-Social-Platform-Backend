
import {
    Controller,
    Post,
    Get,
    Patch,
    Delete,
    Body,
    Param,
    Query,
    ParseUUIDPipe,
} from '@nestjs/common';

import { PostsService } from './posts.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { QueryPostDto } from './dto/query-post.dto';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

@Controller('posts')
@ApiTags('Posts')
export class PostsController {
    constructor(
        private readonly postsService: PostsService,
    ) { }

    @Post()
    @ApiOperation({ summary: 'Create a social media post draft' })
    @ApiResponse({ status: 201, description: 'Post draft created.' })
    create(@Body() dto: CreatePostDto) {
        return this.postsService.create(dto);
    }

    @Get()
    @ApiOperation({ summary: 'List posts with optional filters' })
    findAll(@Query() query: QueryPostDto) {
        return this.postsService.findAll(query);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get a post by ID' })
    @ApiParam({ name: 'id', description: 'Post UUID' })
    @ApiResponse({ status: 404, description: 'Post not found.' })
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.postsService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update a post draft' })
    @ApiParam({ name: 'id', description: 'Post UUID' })
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdatePostDto,
    ) {
        return this.postsService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete a post' })
    @ApiParam({ name: 'id', description: 'Post UUID' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.postsService.remove(id);
    }

    @Patch(':id/submit')
    @ApiOperation({ summary: 'Submit a post for approval' })
    @ApiParam({ name: 'id', description: 'Post UUID' })
    submitForApproval(
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.postsService.submitForApproval(id);
    }
}
