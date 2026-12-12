
import {
    IsString,
    IsNotEmpty,
    MaxLength,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RejectPostDto {
    @ApiProperty({ example: 'Please revise the caption to match the approved brand voice.' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(1000)
    reason!: string;
}
