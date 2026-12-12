import {
    IsArray,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
} from 'class-validator';

export class ValidateContentDto {
    @IsUUID()
    businessId: string;

    @IsString()
    @MaxLength(10000)
    caption: string;

    @IsArray()
    @IsString({ each: true })
    hashtags: string[];

    @IsOptional()
    @IsString()
    @MaxLength(1000)
    cta?: string;
}