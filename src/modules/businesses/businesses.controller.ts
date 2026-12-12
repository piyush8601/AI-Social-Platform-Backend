
import {
    Controller,
    Post,
    Get,
    Patch,
    Delete,
    Body,
    Param,
    ParseUUIDPipe,
} from '@nestjs/common';

import { BusinessesService } from './businesses.service';
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

@Controller('businesses')
@ApiTags('Businesses')
export class BusinessesController {
    constructor(
        private readonly businessesService: BusinessesService,
    ) { }

    @Post()
    @ApiOperation({ summary: 'Create a business profile' })
    @ApiResponse({ status: 201, description: 'Business profile created.' })
    create(@Body() dto: CreateBusinessDto) {
        return this.businessesService.create(dto);
    }

    @Get()
    @ApiOperation({ summary: 'List business profiles' })
    @ApiResponse({ status: 200, description: 'Business profiles returned.' })
    findAll() {
        return this.businessesService.findAll();
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get a business profile by ID' })
    @ApiParam({ name: 'id', description: 'Business UUID' })
    @ApiResponse({ status: 404, description: 'Business not found.' })
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.businessesService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Update a business profile' })
    @ApiParam({ name: 'id', description: 'Business UUID' })
    update(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateBusinessDto,
    ) {
        return this.businessesService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Delete a business profile' })
    @ApiParam({ name: 'id', description: 'Business UUID' })
    remove(@Param('id', ParseUUIDPipe) id: string) {
        return this.businessesService.remove(id);
    }
}
