
import {
    Controller,
    Get,
    Post,
    Param,
    Body,
    ParseUUIDPipe,
} from '@nestjs/common';

import { ApprovalsService } from './approvals.service';
import { RejectPostDto } from './dto/reject-post.dto';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

@Controller('approvals')
@ApiTags('Approvals')
export class ApprovalsController {
    constructor(
        private readonly approvalsService: ApprovalsService,
    ) { }

    @Get()
    @ApiOperation({ summary: 'List approval records' })
    getAllApprovals() {
        return this.approvalsService.getAllApprovals();
    }

    @Get('pending')
    @ApiOperation({ summary: 'List posts awaiting approval' })
    getPendingPosts() {
        return this.approvalsService.getPendingPosts();
    }

    @Get('history/:postId')
    @ApiOperation({ summary: 'Get approval history for a post' })
    @ApiParam({ name: 'postId', description: 'Post UUID' })
    getPostHistory(
        @Param('postId', ParseUUIDPipe) postId: string,
    ) {
        return this.approvalsService.getPostHistory(postId);
    }

    @Post(':postId/approve')
    @ApiOperation({ summary: 'Approve a post' })
    @ApiParam({ name: 'postId', description: 'Post UUID' })
    @ApiResponse({ status: 404, description: 'Post not found.' })
    approve(
        @Param('postId', ParseUUIDPipe) postId: string,
    ) {
        return this.approvalsService.approve(postId);
    }

    @Post(':postId/reject')
    @ApiOperation({ summary: 'Reject a post with a reason' })
    @ApiParam({ name: 'postId', description: 'Post UUID' })
    reject(
        @Param('postId', ParseUUIDPipe) postId: string,
        @Body() dto: RejectPostDto,
    ) {
        return this.approvalsService.reject(postId, dto);
    }
}
