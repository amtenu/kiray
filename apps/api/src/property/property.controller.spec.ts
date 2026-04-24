import { Test, TestingModule } from '@nestjs/testing';
import { PropertyController } from './property.controller';
import { PropertyService } from './property.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertyResponseDto } from './dto/property-response.dto';
import {
  PropertyType,
  ActionType,
  PriceType,
  PropertyStatus,
} from '@prisma/client';

describe('PropertyController', () => {
  let controller: PropertyController;

  //  Mock PropertyService
  const mockPropertyService = {
    create: jest.fn(),
  };

  //Simulates JWT guard attaching user to request
  const mockRequest = {
    user: { userId: 'user123' },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PropertyController],
      providers: [
        {
          provide: PropertyService,
          useValue: mockPropertyService,
        },
      ],
    }).compile();

    controller = module.get<PropertyController>(PropertyController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  //Helper to create valid DTO
  const validDto = (): CreatePropertyDto => {
    const dto = new CreatePropertyDto();
    dto.title = 'Modern Condo in Beltline';
    dto.description = 'Beautiful 2 bedroom condo in Calgary';
    dto.price = 450000;
    dto.priceType = PriceType.ONE_TIME;
    dto.address = '123 Main St SW';
    dto.city = 'Calgary';
    dto.province = 'AB';
    dto.propertyType = PropertyType.CONDO;
    dto.action = ActionType.SELL;
    return dto;
  };

  const mockResponse = (): PropertyResponseDto => {
    const response = new PropertyResponseDto();
    response.id = 'property-123';
    response.slug = 'modern-condo-in-beltline-abc123';
    response.status = PropertyStatus.DRAFT;
    response.title = 'Modern Condo in Beltline';
    response.description = 'Beautiful 2 bedroom condo in Calgary';
    response.price = 450000;
    response.priceType = PriceType.ONE_TIME;
    response.address = '123 Main St SW';
    response.city = 'Calgary';
    response.province = 'AB';
    response.propertyType = PropertyType.CONDO;
    response.action = ActionType.SELL;
    response.bedrooms = null;
    response.bathrooms = null;
    response.squareFeet = null;
    response.photos = [];
    response.featuredImage = null;
    response.views = 0;
    response.createdAt = new Date();
    return response;
  };

  describe('create', () => {
    it('should create a property successfully', async () => {
      const dto = validDto();
      mockPropertyService.create.mockResolvedValue(mockResponse());

      const result = await controller.create(dto, mockRequest);

      expect(result).toBeDefined();
      expect(result.title).toBe(dto.title);
    });

    it('should call service with correct dto and userId', async () => {
      const dto = validDto();
      mockPropertyService.create.mockResolvedValue(mockResponse());

      await controller.create(dto, mockRequest);

      expect(mockPropertyService.create).toHaveBeenCalledWith(
        dto,
        mockRequest.user.userId,
      );
    });

    //Verfy RESPONSE Shape
    it('should return correct response shape', async () => {
      const dto = validDto();
      mockPropertyService.create.mockResolvedValue(mockResponse());

      const result = await controller.create(dto, mockRequest);

      expect(result.id).toBeDefined();
      expect(result.slug).toBeDefined();
      expect(result.status).toBe(PropertyStatus.DRAFT);
      expect(result.photos).toEqual([]);
    });
  });
});
