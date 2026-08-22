/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertyResponseDto } from './dto/property-response.dto';
import { PropertyStatus, Property } from '@prisma/client';
import { UpdatePropertyDto } from './dto/update-property.dto';
import slugify from 'slugify';
import { nanoid } from 'nanoid';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { SearchPropertyDto, SortBy } from './dto/search-property.dto';

const CALGARY_PRICE_MIN = 10000;
const CALGARY_PRICE_MAX = 50000000;
@Injectable()
export class PropertyService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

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
        postedBy: {
          connect: { id: userId }, //Create relationship rather than direct forign key
        },
        photos: [],
        views: 0,
      },
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { role: 'SELLER' },
    });

    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    await this.cacheManager.clear();

    return this.mapToResponse(property);
  }

  async findAll(params: { page: number; limit: number }): Promise<{
    data: PropertyResponseDto[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const { page, limit } = params;

    const cacheKey = `properties:page:${page}:limit:${limit}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached as {
        data: PropertyResponseDto[];
        meta: {
          total: number;
          page: number;
          limit: number;
          totalPages: number;
        };
      };
    }
    const skip = (page - 1) * limit;

    const [properties, total] = await Promise.all([
      this.prisma.property.findMany({
        where: {
          status: 'PUBLISHED',
          isDeleted: false,
        },
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.property.count({
        where: {
          status: 'PUBLISHED',
          isDeleted: false,
        },
      }),
    ]);
    const totalPages = Math.ceil(total / limit);

    const result = {
      data: properties.map((property) => this.mapToResponse(property)),
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
    await this.cacheManager.set(cacheKey, result);
    return result;
  }

  async findOne(slug: string): Promise<PropertyResponseDto> {
    const cacheKey = `property:${slug}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached as PropertyResponseDto;
    }

    const property = await this.prisma.property.findUnique({
      where: { slug },
    });

    if (!property || property.status !== 'PUBLISHED' || property.isDeleted) {
      throw new NotFoundException('Property not found');
    }

    const UpdatedProperty = await this.prisma.property.update({
      where: { id: property.id },
      data: { views: { increment: 1 } },
    });

    const response = this.mapToResponse(UpdatedProperty);

    await this.cacheManager.set(cacheKey, response);
    return response;
  }

  async update(
    id: string,
    dto: UpdatePropertyDto,
    userId: string,
  ): Promise<PropertyResponseDto> {
    const property = await this.prisma.property.findUnique({
      where: { id },
    });
    if (!property || property.isDeleted) {
      throw new NotFoundException('Property not found');
    }

    // 403 = user is authenticated but not authorized
    if (property.postedById !== userId) {
      throw new ForbiddenException(
        'You are not authorized to update this property',
      );
    }
    const updatedProperty = await this.prisma.property.update({
      where: { id },
      data: {
        ...dto,
        slug: property.slug, //slug never changes
      },
    });
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    await (this.cacheManager as any).del(`property:${property.slug}`);
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    await (this.cacheManager as any).clear();

    return this.mapToResponse(updatedProperty);
  }

  // eslint-disable-next-line @typescript-eslint/require-await
  async remove(id: string, userId: string): Promise<void> {
    const property = await this.prisma.property.findUnique({
      where: { id },
    });

    if (!property || property.isDeleted) {
      throw new NotFoundException('Property not found');
    }

    if (property.postedById != userId) {
      throw new ForbiddenException(
        'You are not authorized to delete this property',
      );
    }

    await this.prisma.property.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
      },
    });

    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    await (this.cacheManager as any).del(`property:${property.slug}`);

    // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    await (this.cacheManager as any).clear();
  }
  // eslint-disable-next-line @typescript-eslint/require-await
  async search(dto: SearchPropertyDto): Promise<{
    data: PropertyResponseDto[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      query: string;
    };
  }> {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 10;
    const skip = (page - 1) * limit;

    const cacheKey = `search:${JSON.stringify(dto)}`;
    const cached = await this.cacheManager.get(cacheKey);
    if (cached) {
      return cached as {
        data: PropertyResponseDto[];
        meta: {
          total: number;
          page: number;
          limit: number;
          totalPages: number;
          query: string;
        };
      };
    }
    const where: any = {
      status: 'PUBLISHED',
      isDeleted: false,
      ...(dto.city && { city: dto.city }),
      ...(dto.neighborhood && { neighborhood: dto.neighborhood }),
      ...(dto.propertyType && { propertyType: dto.propertyType }),
      ...(dto.action && { action: dto.action }),
      ...(dto.minBedrooms && { bedrooms: { gte: dto.minBedrooms } }),
      ...(dto.minBathrooms && { bathrooms: { gte: dto.minBathrooms } }),
      ...((dto.minPrice || dto.maxPrice) && {
        price: {
          ...(dto.minPrice && { gte: dto.minPrice }),
          ...(dto.maxPrice && { lte: dto.maxPrice }),
        },
      }),

      ...(dto.q && {
        OR: [
          { title: { contains: dto.q, mode: 'insensitive' } },
          { description: { contains: dto.q, mode: 'insensitive' } },
          { address: { contains: dto.q, mode: 'insensitive' } },
          { neighborhood: { contains: dto.q, mode: 'insensitive' } },
        ],
      }),
    };
    const orderBy = this.buildOrderBy(dto.sortBy);

    const [properties, total] = await Promise.all([
      this.prisma.property.findMany({
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        where,
        orderBy,
        skip,
        take: limit,
      }),
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      this.prisma.property.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    const result = {
      data: properties.map((property) => this.mapToResponse(property)),
      meta: {
        total,
        page,
        limit,
        totalPages,
        query: dto.q ?? '',
      },
    };

    await this.cacheManager.set(cacheKey, result, 120);

    return result;
  }
  private buildOrderBy(sortBy?: SortBy) {
    switch (sortBy) {
      case SortBy.PRICE_ASC:
        return { price: 'asc' as const };
      case SortBy.PRICE_DESC:
        return { price: 'desc' as const };
      case SortBy.MOST_VIEWED:
        return { views: 'desc' as const };
      case SortBy.NEWEST:
      default:
        return { createdAt: 'desc' as const };
    }
  }

  private mapToResponse(property: Property): PropertyResponseDto {
    const response = new PropertyResponseDto();
    response.id = property.id;
    response.slug = property.slug;
    response.status = property.status;
    response.title = property.title;
    response.description = property.description;
    response.price = property.price;
    response.priceType = property.priceType;
    response.address = property.address;
    response.city = property.city;
    response.province = property.province;
    response.propertyType = property.propertyType;
    response.action = property.action;
    response.bedrooms = property.bedrooms;
    response.bathrooms = property.bathrooms;
    response.squareFeet = property.squareFeet;
    response.photos = property.photos;
    response.featuredImage = property.featuredImage;
    response.views = property.views;
    response.createdAt = property.createdAt;
    return response;
  }
}
