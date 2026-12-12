import {
    IsArray,
    IsEnum,
    IsOptional,
    IsString,
    IsUUID,
    IsUrl,
    MaxLength,
    ArrayMinSize,
    ArrayUnique,
} from 'class-validator';

import { SocialPlatform } from '../../common/enums/post.enum';

export class GenerateContentDto {
    @IsUUID()
    businessId: string;

    @IsString()
    @MaxLength(250)
    topic: string;

    @IsOptional()
    @IsString()
    @MaxLength(300)
    targetAudience?: string;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    tone?: string;

    @IsArray()
    @ArrayMinSize(1)
    @ArrayUnique()
    @IsEnum(SocialPlatform, { each: true })
    platforms: SocialPlatform[];

    @IsOptional()
    @IsUrl({ require_protocol: true })
    imageUrl?: string;
}