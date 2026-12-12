
import {
    Controller,
    Post,
    Param,
    Body,
    Headers,
    ParseUUIDPipe,
    Get,
} from '@nestjs/common';

import { PublishingService } from './publishing.service';
import { SchedulePostDto } from './dto/schedule-post.dto';
import {
    ApiHeader,
    ApiOperation,
    ApiParam,
    ApiResponse,
    ApiTags,
} from '@nestjs/swagger';

@Controller('publishing')
@ApiTags('Publishing')
export class PublishingController {
    constructor(
        private readonly publishingService: PublishingService,
    ) { }

    @Post(':postId/publish')
    @ApiOperation({
        summary: 'Publish an approved post immediately',
        description:
            'Creates an idempotent publishing job and queues one task per target platform. Only approved posts can be published.',
    })
    @ApiParam({ name: 'postId', description: 'UUID of the approved post' })
    @ApiHeader({
        name: 'Idempotency-Key',
        required: true,
        description: 'Unique key for this publish request. Reusing it returns the existing job.',
        example: 'publish-post-123-attempt-1',
    })
    @ApiResponse({ status: 201, description: 'Publishing job queued.' })
    @ApiResponse({ status: 400, description: 'Post is not approved or the idempotency key is invalid.' })
    @ApiResponse({ status: 404, description: 'Post not found.' })
    @ApiResponse({ status: 409, description: 'Idempotency key is already assigned to another post.' })
    publishNow(
        @Param('postId', ParseUUIDPipe) postId: string,
        @Headers('idempotency-key') idempotencyKey: string,
    ) {
        return this.publishingService.publishNow(
            postId,
            idempotencyKey,
        );
    }

    @Post(':postId/schedule')
    @ApiOperation({
        summary: 'Schedule an approved post for publishing',
        description:
            'Creates a delayed publishing job for the requested future time. The Idempotency-Key header prevents duplicate jobs.',
    })
    @ApiParam({ name: 'postId', description: 'UUID of the approved post' })
    @ApiHeader({
        name: 'Idempotency-Key',
        required: true,
        description: 'Unique key for this scheduling request.',
        example: 'schedule-post-123-2027-01-01',
    })
    @ApiResponse({ status: 201, description: 'Publishing job scheduled.' })
    @ApiResponse({ status: 400, description: 'Post is not approved, date is not in the future, or idempotency key is invalid.' })
    @ApiResponse({ status: 404, description: 'Post not found.' })
    @ApiResponse({ status: 409, description: 'Idempotency key is already assigned to another post.' })
    schedule(
        @Param('postId', ParseUUIDPipe) postId: string,
        @Headers('idempotency-key') idempotencyKey: string,
        @Body() dto: SchedulePostDto,
    ) {
        return this.publishingService.schedule(
            postId,
            dto,
            idempotencyKey,
        );
    }

    @Get('jobs/:jobId')
    @ApiOperation({
        summary: 'Get publishing job details',
        description: 'Returns the job, related post, and per-platform publishing results.',
    })
    @ApiParam({ name: 'jobId', description: 'Publishing job UUID' })
    @ApiResponse({ status: 200, description: 'Publishing job and platform results returned.' })
    @ApiResponse({ status: 404, description: 'Publishing job not found.' })
    getJobDetails(
        @Param('jobId', ParseUUIDPipe) jobId: string,
    ) {
        return this.publishingService.getJobDetails(jobId);
    }

    @Get('posts/:postId/history')
    @ApiOperation({ summary: 'List publishing jobs for a post' })
    @ApiParam({ name: 'postId', description: 'Post UUID' })
    @ApiResponse({ status: 200, description: 'Publishing history returned, newest first.' })
    @ApiResponse({ status: 404, description: 'Post not found.' })
    getPostPublishingHistory(
        @Param('postId', ParseUUIDPipe) postId: string,
    ) {
        return this.publishingService.getPostPublishingHistory(postId);
    }
}
