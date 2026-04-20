import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertyResponseDto } from './dto/property-response.dto';
import { PropertyStatus } from '@prisma/client';

@Injectable()
export class PropertyService {
  constructor(private readonly prisma: PrismaService) {
    void this.prisma;
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async create(
    dto: CreatePropertyDto,

    userId: string,
  ): Promise<PropertyResponseDto> {
    const mock = new PropertyResponseDto();
    mock.id = userId;

    mock.slug = 'mock-slug';
    mock.status = PropertyStatus.DRAFT;
    mock.title = dto.title;
    mock.description = dto.description;
    mock.price = dto.price;
    mock.priceType = dto.priceType;
    mock.address = dto.address;
    mock.city = dto.city;
    mock.province = dto.province;
    mock.propertyType = dto.propertyType;
    mock.action = dto.action;
    mock.bedrooms = null;
    mock.bathrooms = null;
    mock.squareFeet = null;
    mock.photos = [];
    mock.featuredImage = null;
    mock.views = 0;
    mock.createdAt = new Date();
    return mock;
  }
}
