// Tests for SearchPropertyDto

import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { SearchPropertyDto, SortBy } from './search-property.dto';
import { PropertyType, ActionType } from '@prisma/client';

describe('SearchPropertyDto', () => {
  //  empty search is valid
  it('should pass with no fields', async () => {
    const dto = new SearchPropertyDto();
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  // text search only
  it('should pass with only q provided', async () => {
    const dto = new SearchPropertyDto();
    dto.q = 'condo downtown calgary';
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  // full search
  it('should pass with all fields provided', async () => {
    const dto = plainToInstance(SearchPropertyDto, {
      q: 'condo',
      city: 'Calgary',
      neighborhood: 'Beltline',
      propertyType: PropertyType.CONDO,
      action: ActionType.SELL,
      minPrice: 300000,
      maxPrice: 600000,
      minBedrooms: 2,
      minBathrooms: 1,
      sortBy: SortBy.NEWEST,
      page: 1,
      limit: 10,
    });
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  //  invalid propertyType
  it('should fail if propertyType is invalid', async () => {
    const dto = new SearchPropertyDto();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    (dto as any).propertyType = 'INVALID';
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  // negative price
  it('should fail if minPrice is negative', async () => {
    const dto = plainToInstance(SearchPropertyDto, {
      minPrice: -100,
    });
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  //  invalid sortBy
  it('should fail if sortBy is invalid', async () => {
    const dto = new SearchPropertyDto();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    (dto as any).sortBy = 'INVALID_SORT';
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  // ✅ DEFAULT VALUES
  // eslint-disable-next-line @typescript-eslint/require-await
  it('should have default values', async () => {
    const dto = new SearchPropertyDto();
    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
    expect(dto.sortBy).toBe(SortBy.NEWEST);
  });
});
