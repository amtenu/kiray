/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
// Tests for PropertyService

import { Test, TestingModule } from '@nestjs/testing';
import { PropertyService } from './property.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertyType, ActionType, PriceType } from '@prisma/client';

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

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PropertyService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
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
});
