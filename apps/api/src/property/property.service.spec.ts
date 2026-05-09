/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
// Tests for PropertyService

import { Test, TestingModule } from '@nestjs/testing';
import { PropertyService } from './property.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertyType, ActionType, PriceType } from '@prisma/client';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { SearchPropertyDto, SortBy } from './dto/search-property.dto';

describe('PropertyService', () => {
  let service: PropertyService;

  // Mock PrismaService

  const mockPrismaService = {
    property: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    user: {
      update: jest.fn(),
    },
  };
  const mockCacheManager = {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue(undefined),
    del: jest.fn().mockResolvedValue(undefined),
    clear: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertyService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: CACHE_MANAGER,
          useValue: mockCacheManager,
        },
      ],
    }).compile();

    service = module.get<PropertyService>(PropertyService);
  });

  //Reset mocks between tests , tests always start afresh

  afterEach(() => {
    jest.clearAllMocks();
  });

  // helper to create valid DTO
  const validDto = (): CreatePropertyDto => {
    const dto = new CreatePropertyDto();
    dto.title = 'Modern Condo in Beltline';
    dto.description = 'Beautiful 2 bedroom condo in the heart of Calgary';
    dto.price = 450000;
    dto.priceType = PriceType.ONE_TIME;
    dto.address = '123 Main St SW';
    dto.city = 'Calgary';
    dto.province = 'AB';
    dto.propertyType = PropertyType.CONDO;
    dto.action = ActionType.SELL;
    return dto;
  };

  describe('create', () => {
    it('should create a property successfully', async () => {
      const dto = validDto();
      const userId = 'user123';

      //  Mock what Prisma returns

      mockPrismaService.property.create.mockResolvedValue({
        id: 'property-123',
        ...dto,
        slug: 'modern-condo-in-beltline-abc123',
        status: 'DRAFT',
        postedById: userId,
        isDeleted: false,
        deletedAt: null,
        views: 0,
        photos: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      mockPrismaService.user.update.mockResolvedValue({});

      const result = await service.create(dto, userId);

      expect(result).toBeDefined();
      expect(result.title).toBe(dto.title);
      expect(result.status).toBe('DRAFT');
    });

    //slug
    it('should generate a slug from title', async () => {
      const dto = validDto();
      const userId = 'user123';

      mockPrismaService.property.create.mockResolvedValue({
        id: 'property-123',
        ...dto,
        slug: 'modern-condo-in-beltline-abc123',
        status: 'DRAFT',
        postedById: userId,
        isDeleted: false,
        deletedAt: null,
        views: 0,
        photos: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      mockPrismaService.user.update.mockResolvedValue({});

      const result = await service.create(dto, userId);
      expect(result.slug).toBeDefined();
      expect(result.slug).toContain('modern-condo-in-beltline');
    });

    //DRAFT
    it('should set status to DRAFT by default', async () => {
      const dto = validDto();
      const userId = 'user123';

      mockPrismaService.property.create.mockResolvedValue({
        id: 'property-123',
        ...dto,
        slug: 'modern-condo-in-beltline-abc123',
        status: 'DRAFT',
        postedById: userId,
        isDeleted: false,
        deletedAt: null,
        views: 0,
        photos: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      mockPrismaService.user.update.mockResolvedValue({});

      const result = await service.create(dto, userId);
      expect(result.status).toBe('DRAFT');
    });

    // USER ROLE
    it('should update user role to SELLER', async () => {
      const dto = validDto();
      const userId = 'user123';

      mockPrismaService.property.create.mockResolvedValue({
        id: 'property-123',
        ...dto,
        slug: 'modern-condo-in-beltline-abc123',
        status: 'DRAFT',
        postedById: userId,
        isDeleted: false,
        deletedAt: null,
        views: 0,
        photos: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      mockPrismaService.user.update.mockResolvedValue({});

      await service.create(dto, userId);

      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: userId },
        data: { role: 'SELLER' },
      });
    });

    //  Price too low
    it('should fail if price is below minimum', async () => {
      const dto = validDto();
      dto.price = 5000; // <  $10,000 minimum
      const userId = 'user123';

      await expect(service.create(dto, userId)).rejects.toThrow(
        'Price must be at least $10,000 CAD',
      );
    });

    // Price too high could be adjusted
    it('should fail if price is above maximum', async () => {
      const dto = validDto();
      dto.price = 60000000; // > $50,000,000 maximum
      const userId = 'user123';

      await expect(service.create(dto, userId)).rejects.toThrow(
        'Price cannot exceed $50,000,000 CAD',
      );
    });
  });
  describe('findAll', () => {
    it('should return paginated properties', async () => {
      const mockProperties = [
        {
          id: 'property-123',
          title: 'Modern Condo in Beltline',
          description: 'Beautiful condo',
          price: 450000,
          priceType: 'ONE_TIME',
          status: 'PUBLISHED',
          slug: 'modern-condo-in-beltline-abc123',
          address: '123 Main St SW',
          city: 'Calgary',
          province: 'AB',
          propertyType: 'CONDO',
          action: 'SELL',
          bedrooms: 2,
          bathrooms: 1,
          squareFeet: 950,
          photos: [],
          featuredImage: null,
          views: 0,
          isDeleted: false,
          deletedAt: null,
          postedById: 'user123',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockPrismaService.property.findMany.mockResolvedValue(mockProperties);
      mockPrismaService.property.count = jest.fn().mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toBeDefined();
      expect(result.meta).toBeDefined();
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(10);
      expect(result.meta.total).toBe(1);
      expect(result.meta.totalPages).toBe(1);
    });

    it('should only return PUBLISHED properties', async () => {
      mockPrismaService.property.findMany.mockResolvedValue([]);
      mockPrismaService.property.count = jest.fn().mockResolvedValue(0);

      await service.findAll({ page: 1, limit: 10 });

      expect(mockPrismaService.property.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: 'PUBLISHED',
            isDeleted: false,
          }),
        }),
      );
    });

    it('should not expose sensitive fields', async () => {
      const mockProperties = [
        {
          id: 'property-123',
          title: 'Modern Condo',
          description: 'Beautiful condo',
          price: 450000,
          priceType: 'ONE_TIME',
          status: 'PUBLISHED',
          slug: 'modern-condo-abc123',
          address: '123 Main St SW',
          city: 'Calgary',
          province: 'AB',
          propertyType: 'CONDO',
          action: 'SELL',
          bedrooms: 2,
          bathrooms: 1,
          squareFeet: 950,
          photos: [],
          featuredImage: null,
          views: 0,
          isDeleted: false,
          deletedAt: null,
          postedById: 'user123',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockPrismaService.property.findMany.mockResolvedValue(mockProperties);
      mockPrismaService.property.count = jest.fn().mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 });

      result.data.forEach((property) => {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
        expect((property as any).isDeleted).toBeUndefined();
        expect((property as any).deletedAt).toBeUndefined();
        expect((property as any).postedById).toBeUndefined();
      });
    });

    it('should return empty array when no properties exist', async () => {
      mockPrismaService.property.findMany.mockResolvedValue([]);
      mockPrismaService.property.count = jest.fn().mockResolvedValue(0);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    it('should calculate pagination correctly', async () => {
      mockPrismaService.property.findMany.mockResolvedValue([]);
      mockPrismaService.property.count = jest.fn().mockResolvedValue(25);

      const result = await service.findAll({ page: 1, limit: 10 });

      expect(result.meta.totalPages).toBe(3);
    });
  });
  describe('findOne', () => {
    const mockProperty = {
      id: 'property-456',
      title: 'Modern Condo in Beltline',
      description: 'Beautiful condo',
      price: 600000,
      priceType: 'ONE_TIME',
      status: 'PUBLISHED',
      slug: 'modern-condo-in-beltline-abc123',
      address: '123 Main St SW',
      city: 'Calgary',
      province: 'AB',
      propertyType: 'CONDO',
      action: 'SELL',
      bedrooms: 2,
      bathrooms: 1,
      squareFeet: 950,
      photos: [],
      featuredImage: null,
      views: 0,
      isDeleted: false,
      deletedAt: null,
      postedById: 'user123',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // HAPPY PATH
    it('should return a property by slug', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.property.update.mockResolvedValue({
        ...mockProperty,
        views: 1,
      });

      const result = await service.findOne('modern-condo-in-beltline-abc123');

      expect(result).toBeDefined();
      expect(result.title).toBe(mockProperty.title);
      expect(result.slug).toBe(mockProperty.slug);
    });

    it('should increment view count', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.property.update.mockResolvedValue({
        ...mockProperty,
        views: 1,
      });

      await service.findOne('modern-condo-in-beltline-abc123');

      expect(mockPrismaService.property.update).toHaveBeenCalledWith({
        where: { id: mockProperty.id },
        data: { views: { increment: 1 } },
      });
    });

    // Not found
    it('should throw 404 if property not found', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(null);

      await expect(service.findOne('non-existent-slug')).rejects.toThrow(
        'Property not found',
      );
    });

    //  Draft
    it('should throw 404 if property is DRAFT', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue({
        ...mockProperty,
        status: 'DRAFT',
      });

      await expect(
        service.findOne('modern-condo-in-beltline-abc123'),
      ).rejects.toThrow('Property not found');
    });

    // Deleted
    it('should throw 404 if property is deleted', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue({
        ...mockProperty,
        isDeleted: true,
      });

      await expect(
        service.findOne('modern-condo-in-beltline-abc123'),
      ).rejects.toThrow('Property not found');
    });
  });
  describe('update', () => {
    const mockProperty = {
      id: 'property123',
      title: 'Modern Condo in Beltline',
      description: 'Beautiful condo',
      price: 800000,
      priceType: 'ONE_TIME',
      status: 'PUBLISHED',
      slug: 'modern-condo-in-beltline-abc123',
      address: '123 Main St SW',
      city: 'Calgary',
      province: 'AB',
      propertyType: 'CONDO',
      action: 'SELL',
      bedrooms: 2,
      bathrooms: 1,
      squareFeet: 950,
      photos: [],
      featuredImage: null,
      views: 5,
      isDeleted: false,
      deletedAt: null,
      postedById: 'user123',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('should update a property successfully', async () => {
      const updateDto = new UpdatePropertyDto();
      updateDto.price = 500000;

      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.property.update.mockResolvedValue({
        ...mockProperty,
        price: 500000,
      });

      // eslint-disable-next-line @typescript-eslint/await-thenable
      const result = await service.update('property123', updateDto, 'user123');

      expect(result.price).toBe(500000);
      expect(result.title).toBe(mockProperty.title);
    });

    // slug remain the same
    it('should not change slug when title is updated', async () => {
      const updateDto = new UpdatePropertyDto();
      updateDto.title = 'Luxury Penthouse in Beltline';

      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.property.update.mockResolvedValue({
        ...mockProperty,
        title: 'Luxury Penthouse in Beltline',
      });

      // eslint-disable-next-line @typescript-eslint/await-thenable
      const result = await service.update('property123', updateDto, 'user123');

      expect(result.slug).toBe(mockProperty.slug);
    });

    // Not owner
    it('should throw 403 if user is not the owner', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);

      await expect(
        service.update(
          'property123',
          new UpdatePropertyDto(),
          'different-user',
        ),
      ).rejects.toThrow('You are not authorized to update this property');
    });

    // not found
    it('should throw 404 if property not found', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(null);

      await expect(
        service.update('property123', new UpdatePropertyDto(), 'user123'),
      ).rejects.toThrow('Property not found');
    });

    // deleted
    it('should throw 404 if property is deleted', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue({
        ...mockProperty,
        isDeleted: true,
      });

      await expect(
        service.update('property123', new UpdatePropertyDto(), 'user123'),
      ).rejects.toThrow('Property not found');
    });
  });
  describe('remove', () => {
    const mockProperty = {
      id: 'property123',
      title: 'Modern Condo in Beltline',
      description: 'Beautiful condo',
      price: 850000,
      priceType: 'ONE_TIME',
      status: 'PUBLISHED',
      slug: 'modern-condo-in-beltline-abc123',
      address: '123 Main St SW',
      city: 'Calgary',
      province: 'AB',
      propertyType: 'CONDO',
      action: 'SELL',
      bedrooms: 5,
      bathrooms: 3,
      squareFeet: 950,
      photos: [],
      featuredImage: null,
      views: 5,
      isDeleted: false,
      deletedAt: null,
      postedById: 'user123',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // success
    it('should soft delete a property successfully', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.property.update.mockResolvedValue({
        ...mockProperty,
        isDeleted: true,
        deletedAt: new Date(),
      });

      await expect(
        service.remove('property123', 'user123'),
      ).resolves.toBeUndefined();
    });

    //soft delete
    it('should set isDeleted and deletedAt', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.property.update.mockResolvedValue({
        ...mockProperty,
        isDeleted: true,
        deletedAt: new Date(),
      });

      await service.remove('property123', 'user123');

      expect(mockPrismaService.property.update).toHaveBeenCalledWith({
        where: { id: 'property123' },
        data: {
          isDeleted: true,
          deletedAt: expect.any(Date),
        },
      });
    });

    // not found
    it('should throw 404 if property not found', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(null);

      await expect(service.remove('property123', 'user123')).rejects.toThrow(
        'Property not found',
      );
    });

    // already deleted
    it('should throw 404 if property already deleted', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue({
        ...mockProperty,
        isDeleted: true,
      });

      await expect(service.remove('property-123', 'user-123')).rejects.toThrow(
        'Property not found',
      );
    });

    //not owner
    it('should throw 403 if user is not the owner', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);

      await expect(
        service.remove('property123', 'different-user'),
      ).rejects.toThrow('You are not authorized to delete this property');
    });
  });
  describe('search', () => {
    const mockProperties = [
      {
        id: 'property-123',
        title: 'Modern Condo in Beltline',
        description: 'Beautiful condo',
        price: 450000,
        priceType: 'ONE_TIME',
        status: 'PUBLISHED',
        slug: 'modern-condo-in-beltline-abc123',
        address: '123 Main St SW',
        city: 'Calgary',
        province: 'AB',
        neighborhood: 'Beltline',
        propertyType: 'CONDO',
        action: 'SELL',
        bedrooms: 2,
        bathrooms: 1,
        squareFeet: 950,
        photos: [],
        featuredImage: null,
        views: 50,
        isDeleted: false,
        deletedAt: null,
        postedById: 'user-123',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    //  empty search
    it('should return latest listings for empty search', async () => {
      mockPrismaService.property.findMany.mockResolvedValue(mockProperties);
      mockPrismaService.property.count.mockResolvedValue(1);

      const dto = new SearchPropertyDto();
      const result = await service.search(dto);

      expect(result.data).toBeDefined();
      expect(result.meta).toBeDefined();
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(10);
    });

    // search by text
    it('should search by text query', async () => {
      mockPrismaService.property.findMany.mockResolvedValue(mockProperties);
      mockPrismaService.property.count.mockResolvedValue(1);

      const dto = new SearchPropertyDto();
      dto.q = 'condo';
      const result = await service.search(dto);

      expect(result.data.length).toBeGreaterThan(0);
      expect(result.meta.query).toBe('condo');
    });

    //  filter by city
    it('should filter by city', async () => {
      mockPrismaService.property.findMany.mockResolvedValue(mockProperties);
      mockPrismaService.property.count.mockResolvedValue(1);

      const dto = new SearchPropertyDto();
      dto.city = 'Calgary';
      const result = await service.search(dto);

      expect(mockPrismaService.property.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            city: 'Calgary',
          }),
        }),
      );
      expect(result.data).toBeDefined();
    });

    //filter by price range
    it('should filter by price range', async () => {
      mockPrismaService.property.findMany.mockResolvedValue(mockProperties);
      mockPrismaService.property.count.mockResolvedValue(1);

      const dto = new SearchPropertyDto();
      dto.minPrice = 300000;
      dto.maxPrice = 600000;
      const result = await service.search(dto);

      expect(mockPrismaService.property.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            price: expect.objectContaining({
              gte: 300000,
              lte: 600000,
            }),
          }),
        }),
      );
      expect(result.data).toBeDefined();
    });

    //  filter by propertyType
    it('should filter by propertyType', async () => {
      mockPrismaService.property.findMany.mockResolvedValue(mockProperties);
      mockPrismaService.property.count.mockResolvedValue(1);

      const dto = new SearchPropertyDto();
      dto.propertyType = PropertyType.CONDO;
      const result = await service.search(dto);

      expect(mockPrismaService.property.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            propertyType: PropertyType.CONDO,
          }),
        }),
      );
      expect(result.data).toBeDefined();
    });

    // empty results
    it('should return empty array when no properties match', async () => {
      mockPrismaService.property.findMany.mockResolvedValue([]);
      mockPrismaService.property.count.mockResolvedValue(0);

      const dto = new SearchPropertyDto();
      dto.q = 'nonexistent property xyz';
      const result = await service.search(dto);

      expect(result.data).toEqual([]);
      expect(result.meta.total).toBe(0);
    });

    //  all filters combined
    it('should handle all filters combined', async () => {
      mockPrismaService.property.findMany.mockResolvedValue(mockProperties);
      mockPrismaService.property.count.mockResolvedValue(1);

      const dto = new SearchPropertyDto();
      dto.q = 'condo';
      dto.city = 'Calgary';
      dto.propertyType = PropertyType.CONDO;
      dto.action = ActionType.SELL;
      dto.minPrice = 300000;
      dto.maxPrice = 600000;
      dto.minBedrooms = 2;
      dto.sortBy = SortBy.PRICE_ASC;
      dto.page = 1;
      dto.limit = 10;

      const result = await service.search(dto);
      expect(result.data).toBeDefined();
      expect(result.meta).toBeDefined();
    });
  });
});
