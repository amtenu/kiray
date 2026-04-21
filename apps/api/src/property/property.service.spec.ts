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
      const userId = 'user-123';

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
});
