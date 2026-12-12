import { Body, Controller, Post } from '@nestjs/common';

import { AiService } from './ai.service';
import { GenerateContentDto } from './dto/generate-content.dto';
import { RegenerateContentDto } from './dto/regenerate-content.dto';
import { ValidateContentDto } from './dto/validate-content.dto';

@Controller('ai')
export class AiController {
    constructor(private readonly aiService: AiService) { }

    @Post('generate')
    generate(@Body() dto: GenerateContentDto) {
        return this.aiService.generateAndSave(dto);
    }

    @Post('regenerate')
    regenerate(@Body() dto: RegenerateContentDto) {
        return this.aiService.regenerate(dto);
    }

    @Post('validate')
    validate(@Body() dto: ValidateContentDto) {
        return this.aiService.validateContent(dto);
    }
}