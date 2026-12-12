
import {
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateBusinessDto } from './dto/create-business.dto';
import { UpdateBusinessDto } from './dto/update-business.dto';
import { Business } from 'src/database/models/business.entity';

@Injectable()
export class BusinessesService {
    constructor(
        @InjectRepository(Business)
        private readonly businessRepository: Repository<Business>,
    ) { }

    async create(dto: CreateBusinessDto) {
        const business = this.businessRepository.create(dto);

        return this.businessRepository.save(business);
    }

    async findAll() {
        return this.businessRepository.find({
            order: { createdAt: 'DESC' },
        });
    }

    async findOne(id: string) {
        const business = await this.businessRepository.findOne({
            where: { id },
        });

        if (!business) {
            throw new NotFoundException('Business not found');
        }

        return business;
    }

    async update(id: string, dto: UpdateBusinessDto) {
        const business = await this.findOne(id);

        Object.assign(business, dto);

        return this.businessRepository.save(business);
    }

    async remove(id: string) {
        const business = await this.findOne(id);

        await this.businessRepository.remove(business);

        return {
            message: 'Business deleted successfully',
        };
    }
}
