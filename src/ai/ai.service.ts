import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Business } from '../database/models/business.entity';
import { PostStatus } from '../common/enums/post.enum';
import { PostsService } from '../modules/posts/posts.service';
import { AiClientService } from './ai-client.service';
import { AiClaimValidationService } from './claim-validation.service';
import { ValidateContentDto } from './dto/validate-content.dto';
import { GenerateContentDto } from './dto/generate-content.dto';
import { RegenerateContentDto } from './dto/regenerate-content.dto';
import { CONTENT_GENERATION_SYSTEM_PROMPT } from './prompts/content-generation.prompt';
import { aiBadGatewayException, toAiException } from './ai-error.util';
import type { GeneratedContent } from './interfaces/generated-content.interface';

@Injectable()
export class AiService {
    constructor(
        private readonly aiClient: AiClientService,
        private readonly claimValidator: AiClaimValidationService,
        private readonly postsService: PostsService,
        @InjectRepository(Business)
        private readonly businessRepository: Repository<Business>,
    ) { }

    async validateContent(dto: ValidateContentDto) {
        const signal = AbortSignal.timeout(this.aiClient.getTimeoutMs());
        const validation = await this.claimValidator.validateContent({
            businessId: dto.businessId,
            caption: dto.caption,
            hashtags: dto.hashtags,
            cta: dto.cta || '',
        }, signal);

        return {
            success: validation.isValid,
            message: validation.isValid
                ? 'Content passed business claim validation.'
                : 'Some claims could not be verified. Please review the content.',
            validation,
        };
    }

    private async generateContent(
        business: Business,
        topic: string,
        audience: string,
        tone: string,
        signal: AbortSignal,
        instructions?: string,
    ): Promise<GeneratedContent> {
        let response;

        try {
            response = await this.aiClient.getClient().chat.completions.create({
                model: this.aiClient.getModel(),
                messages: [
                    { role: 'system', content: CONTENT_GENERATION_SYSTEM_PROMPT },
                    {
                        role: 'user',
                        content: JSON.stringify({
                            business: {
                                name: business.name,
                                industry: business.industry,
                                description: business.description,
                                productsServices: business.productsServices || [],
                                verifiedFacts: business.verifiedFacts || [],
                            },
                            topic,
                            targetAudience: audience,
                            preferredTone: tone,
                            additionalInstructions: instructions || '',
                        }),
                    },
                ],
                response_format: { type: 'json_object' },
                ...this.aiClient.getGenerationConfig(),
            }, { signal });
        } catch (error) {
            throw toAiException(error, signal);
        }

        const raw = response.choices[0]?.message?.content;
        console.log("Raw ====> ", raw)
        if (!raw) {
            throw aiBadGatewayException(
                'AI returned an empty response. Please try again.',
            );
        }

        let parsed: unknown;
        try {
            parsed = JSON.parse(raw);
            console.log("Parsed Raw ====>" ,parsed)
        } catch {
            throw aiBadGatewayException(
                'AI returned an invalid content response. Please try again.',
            );
        }

        const content = parsed as Partial<GeneratedContent>;
        if (
            typeof content.caption !== 'string' ||
            !Array.isArray(content.hashtags) ||
            !content.hashtags.every((tag) => typeof tag === 'string') ||
            typeof content.cta !== 'string'
        ) {
            throw aiBadGatewayException(
                'AI returned incomplete content. Please try again.',
            );
        }

        return content as GeneratedContent;
    }

    private async validateGeneratedContent(
        businessId: string,
        content: GeneratedContent,
        signal: AbortSignal,
    ) {
        return this.claimValidator.validateContent({ businessId, ...content }, signal);
    }

    async generateAndSave(dto: GenerateContentDto) {
        const business = await this.businessRepository.findOne({
            where: { id: dto.businessId },
        });
        if (!business) throw new NotFoundException('Business not found');

        const audience = dto.targetAudience?.trim() || business.targetAudience?.trim();
        if (!audience) {
            throw new BadRequestException(
                'Target audience is required. Add it to the business profile or generation request.',
            );
        }

        const signal = AbortSignal.timeout(this.aiClient.getTimeoutMs());
        const content = await this.generateContent(
            business,
            dto.topic,
            audience,
            dto.tone?.trim() || business.preferredTone || 'Professional',
            signal,
        );
        const validation = await this.validateGeneratedContent(business.id, content, signal);

        if (!validation.isValid) {
            return {
                success: false,
                message: 'Generated content contains claims that could not be verified. Review or regenerate it.',
                saved: false,
                content,
                validation,
            };
        }

        const post = await this.postsService.create({
            businessId: business.id,
            topic: dto.topic,
            caption: content.caption,
            hashtags: content.hashtags,
            cta: content.cta,
            platforms: dto.platforms,
            ...(dto.imageUrl ? { imageUrl: dto.imageUrl } : {}),
        });

        return {
            success: true,
            message: 'Content generated and saved as a draft.',
            saved: true,
            post,
            validation,
        };
    }

    async regenerate(dto: RegenerateContentDto) {
        const post = await this.postsService.findOne(dto.postId);
        if (![PostStatus.DRAFT, PostStatus.REJECTED].includes(post.status)) {
            throw new BadRequestException(
                'Only draft or rejected posts can be regenerated.',
            );
        }

        const business = await this.businessRepository.findOne({
            where: { id: post.businessId },
        });
        if (!business) throw new NotFoundException('Business not found');

        const audience = business.targetAudience?.trim();
        if (!audience) {
            throw new BadRequestException(
                'Target audience is missing from the business profile.',
            );
        }

        const signal = AbortSignal.timeout(this.aiClient.getTimeoutMs());
        const content = await this.generateContent(
            business,
            post.topic,
            audience,
            business.preferredTone || 'Professional',
            signal,
            dto.instructions,
        );
        const validation = await this.validateGeneratedContent(business.id, content, signal);

        return {
            success: validation.isValid,
            message: validation.isValid
                ? 'New content generated. Review it before saving your changes.'
                : 'The new content contains claims that could not be verified. Review or regenerate it.',
            saved: false,
            postId: post.id,
            content,
            validation,
        };
    }
}
