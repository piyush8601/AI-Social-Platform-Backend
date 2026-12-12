import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class RegenerateContentDto {
    @IsUUID()
    postId: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    instructions?: string;
}