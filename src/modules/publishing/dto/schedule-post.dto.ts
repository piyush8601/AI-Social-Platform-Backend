
import {
    IsDateString,
    IsNotEmpty,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SchedulePostDto {
    @ApiProperty({
        description: 'Future date and time to publish, expressed as an ISO 8601 timestamp.',
        example: '2027-01-15T14:30:00.000Z',
        format: 'date-time',
    })
    @IsDateString()
    @IsNotEmpty()
    scheduledAt!: string;
}
