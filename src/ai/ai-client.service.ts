import {
    Injectable,
    OnModuleInit,
    ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

@Injectable()
export class AiClientService implements OnModuleInit {
    private client: OpenAI | undefined;

    constructor(private readonly config: ConfigService) { }

    onModuleInit() {
        const apiKey = this.config.get<string>('AI_API_KEY');
        const baseURL = this.config.get<string>('AI_BASE_URL');

        if (!apiKey || !baseURL) {
            throw new Error('AI_API_KEY and AI_BASE_URL are required');
        }

        this.client = new OpenAI({
            apiKey,
            baseURL,
            timeout: this.getTimeoutMs(),
            maxRetries: 0,
        });
    }

    getClient(): OpenAI {
        if (!this.client) {
            throw new ServiceUnavailableException(
                'AI client is not initialized',
            );
        }

        return this.client;
    }

    getModel(): string {
        return this.config.get<string>(
            'AI_MODEL',
            'llama-3.3-70b-versatile',
        );
    }

    getTimeoutMs(): number {
        return Number(this.config.get<number>('AI_TIMEOUT', 30000));
    }

    getGenerationConfig() {
        return {
            temperature: Number(this.config.get<number>('AI_TEMPERATURE', 0.7)),
            max_tokens: Number(this.config.get<number>('AI_MAX_TOKENS', 1500)),
        };
    }
}
