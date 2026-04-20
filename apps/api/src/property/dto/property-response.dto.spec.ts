/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */

import { PropertyResponseDto } from './property-response.dto';
import {
  PropertyType,
  ActionType,
  PriceType,
  PropertyStatus,
} from '@prisma/client';

describe('PropertyResponseDto', () => {
  const mockDatabaseResponse = () => {
    const dto = new PropertyResponseDto();
    dto.id = 'cjld2cjxh0000';
    dto.slug = 'modern-condo-beltline-abc123';
    dto.status = PropertyStatus.PUBLISHED;
    dto.title = 'Modern Condo in Beltline';
    dto.description = 'Beautiful 2 bedroom condo';
    dto.price = 450000;
    dto.priceType = PriceType.ONE_TIME;
    dto.address = '123 Main St SW';
    dto.city = 'Calgary';
    dto.province = 'AB';
    dto.propertyType = PropertyType.CONDO;
    dto.action = ActionType.SELL;
    dto.bedrooms = 2;
    dto.bathrooms = 1;
    dto.squareFeet = 950;
    dto.photos = ['https://s3.amazonaws.com/photo1.jpg'];
    dto.featuredImage = 'https://s3.amazonaws.com/photo1.jpg';
    dto.views = 0;
    dto.createdAt = new Date();
    return dto;
  };

  it('should have all required fields', () => {
    const dto = mockDatabaseResponse();
    expect(dto.id).toBeDefined();
    expect(dto.slug).toBeDefined();
    expect(dto.title).toBeDefined();
    expect(dto.description).toBeDefined();
    expect(dto.price).toBeDefined();
    expect(dto.priceType).toBeDefined();
    expect(dto.status).toBeDefined();
    expect(dto.address).toBeDefined();
    expect(dto.city).toBeDefined();
    expect(dto.province).toBeDefined();
    expect(dto.propertyType).toBeDefined();
    expect(dto.action).toBeDefined();
    expect(dto.photos).toBeDefined();
    expect(dto.views).toBeDefined();
    expect(dto.createdAt).toBeDefined();
  });

  // sensitive fields never exposed
  it('should never expose sensitive fields', () => {
    const dto = mockDatabaseResponse();
    expect((dto as any).isDeleted).toBeUndefined();
    expect((dto as any).deletedAt).toBeUndefined();
    expect((dto as any).postedById).toBeUndefined();
    expect((dto as any).password).toBeUndefined();
  });

  it('should have photos as an array', () => {
    const dto = mockDatabaseResponse();
    expect(Array.isArray(dto.photos)).toBe(true);
  });
});
