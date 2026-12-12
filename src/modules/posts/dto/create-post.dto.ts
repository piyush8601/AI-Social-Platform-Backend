import {
    IsString,
    IsNotEmpty,
    IsUUID,
    IsArray,
    IsEnum,
    ArrayNotEmpty,
    ArrayUnique,
    IsOptional,
    MaxLength,
    IsUrl,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SocialPlatform } from 'src/common/enums/post.enum';

export class CreatePostDto {
    @ApiProperty({ description: 'UUID of the business this post belongs to.' })
    @IsUUID()
    businessId: string;

    @ApiProperty({ example: 'Announcing our seasonal menu' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(250)
    topic: string;

    @ApiProperty({ example: 'Fresh flavors have arrived. Visit us this week!' })
    @IsString()
    @IsNotEmpty()
    caption: string;

    @ApiProperty({ type: [String], example: ['seasonal', 'local'] })
    @IsArray()
    @IsString({ each: true })
    hashtags: string[];

    @ApiPropertyOptional({ example: 'Visit our website to learn more.' })
    @IsOptional()
    @IsString()
    cta?: string;

    @ApiProperty({ enum: SocialPlatform, isArray: true })
    @IsArray()
    @ArrayNotEmpty()
    @ArrayUnique()
    @IsEnum(SocialPlatform, { each: true })
    platforms: SocialPlatform[];

    @ApiPropertyOptional({ example: 'https://example.com/post-image.jpg' })
    @IsOptional()
    @IsUrl({ require_protocol: true })
    imageUrl?: string;
}
