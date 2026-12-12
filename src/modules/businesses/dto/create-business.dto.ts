import {
    IsString,
    IsNotEmpty,
    IsOptional,
    IsUrl,
    IsArray,
    ArrayNotEmpty,
    IsIn,
    MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBusinessDto {
    @ApiProperty({ example: 'Acme Coffee', description: 'Public-facing business name.' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    name!: string;

    @ApiProperty({ example: 'Food and beverage' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    industry!: string;

    @ApiProperty({ example: 'Independent coffee roaster serving local communities.' })
    @IsString()
    @IsNotEmpty()
    description!: string;

    @ApiPropertyOptional({ example: 'https://example.com' })
    @IsOptional()
    @IsUrl({ require_tld: true })
    website?: string;

    @ApiProperty({ type: [String], example: ['Coffee', 'Tea'] })
    @IsArray()
    @ArrayNotEmpty()
    @IsString({ each: true })
    productsServices!: string[];

    @ApiProperty({ example: 'Coffee enthusiasts in the local area' })
    @IsString()
    @IsNotEmpty()
    targetAudience!: string;

    @ApiPropertyOptional({
        enum: ['Professional', 'Casual', 'Friendly', 'Humorous', 'Inspirational', 'Persuasive'],
        default: 'Professional',
    })
    @IsOptional()
    @IsString()
    @IsIn(['Professional', 'Casual', 'Friendly', 'Humorous', 'Inspirational', 'Persuasive'])
    preferredTone?: string;

    @ApiPropertyOptional({ type: [String], example: ['Locally roasted', 'Organic beans'] })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    verifiedFacts?: string[];
}
