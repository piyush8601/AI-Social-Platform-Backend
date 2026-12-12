import {
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Business } from '../database/models/business.entity';
import { AiClientService } from './ai-client.service';
import { CLAIM_VALIDATION_SYSTEM_PROMPT } from './prompts/claim-validation.prompt';
import { aiBadGatewayException, toAiException } from './ai-error.util';
import type {
    ClaimValidationResult,
    GeneratedContent,
} from './interfaces/generated-content.interface';

@Injectable()
export class AiClaimValidationService {
    constructor(
        @InjectRepository(Business)
        private readonly businessRepository: Repository<Business>,
        private readonly aiClient: AiClientService,
    ) { }

    async validateContent(
        input: { businessId: string } & GeneratedContent,
        signal: AbortSignal,
    ): Promise<ClaimValidationResult> {
        const business = await this.businessRepository.findOne({
            where: { id: input.businessId },
        });
        if (!business) throw new NotFoundException('Business not found');

        let response;
        try {
            response = await this.aiClient.getClient().chat.completions.create({
                model: this.aiClient.getModel(),
                messages: [
                    { role: 'system', content: CLAIM_VALIDATION_SYSTEM_PROMPT },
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
                            content: {
                                caption: input.caption,
                                hashtags: input.hashtags,
                                cta: input.cta,
                            },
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
        if (!raw) {
            throw aiBadGatewayException(
                'AI returned an empty validation response. Please try again.',
            );
        }

        let result: unknown;
        try {
            result = JSON.parse(raw);
        } catch {
            throw aiBadGatewayException(
                'AI returned an invalid validation response. Please try again.',
            );
        }

        const validation = result as Partial<ClaimValidationResult>;
        if (
            typeof validation.isValid !== 'boolean' ||
            !Array.isArray(validation.unsupportedClaims) ||
            !Array.isArray(validation.warnings) ||
            typeof validation.explanation !== 'string'
        ) {
            throw aiBadGatewayException(
                'AI returned incomplete validation results. Please try again.',
            );
        }

        return validation as ClaimValidationResult;
    }
}
