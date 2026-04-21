import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertyResponseDto } from './dto/property-response.dto';
import { PropertyStatus } from '@prisma/client';
import slugify from 'slugify';
import { nanoid } from 'nanoid';

const CALGARY_PRICE_MIN = 10000;
const CALGARY_PRICE_MAX = 50000000;
@Injectable()
export class PropertyService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    dto: CreatePropertyDto,

    userId: string,
  ): Promise<PropertyResponseDto> {
    if (dto.price < CALGARY_PRICE_MIN) {
      throw new BadRequestException('Price must be at least $10,000 CAD');
    }

    if (dto.price > CALGARY_PRICE_MAX) {
      throw new BadRequestException('Price cannot exceed $50,000,000 CAD');
    }

    const slug = `${slugify(dto.title, { lower: true })}-${nanoid(6)}`;

    const property = await this.prisma.property.create({
      data: {
        ...dto,
        slug,
        status: PropertyStatus.DRAFT,
        postedById: userId,
        photos: [],
        views: 0,
      },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { role: 'SELLER' },
    });

    const response = new PropertyResponseDto();
    response.id = property.id;
    response.slug = property.slug;
    response.status = PropertyStatus.DRAFT;
    response.title = dto.title;
    response.description = dto.description;
    response.price = dto.price;
    response.priceType = dto.priceType;
    response.address = dto.address;
    response.city = dto.city;
    response.province = dto.province;
    response.propertyType = dto.propertyType;
    response.action = dto.action;
    response.bedrooms = null;
    response.bathrooms = null;
    response.squareFeet = null;
    response.photos = [];
    response.featuredImage = null;
    response.views = 0;
    response.createdAt = new Date();
    return response;
  }
}
