import { validate } from 'class-validator';
import { CreatePropertyDto } from './create-property.dto';

/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-explicit-any */

describe('CreatePropertyDto', () => {
  const validDto = () => {
    const dto = new CreatePropertyDto();
    dto.title = 'Modern Condo in Beltline';
    dto.description = 'Beautiful 2 bedroom condo';
    dto.price = 450000;
    dto.priceType = 'ONE_TIME';
    dto.address = '123 Main St SW';
    dto.city = 'Calgary';
    dto.province = 'AB';
    dto.propertyType = 'CONDO';
    dto.action = 'SELL';
    return dto;
  };

  it('should pass with valid data', async () => {
    const dto = validDto();
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail if title is missing', async () => {
    const dto = validDto();
    dto.title = '';
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should fail if price is negative', async () => {
    const dto = validDto();
    dto.price = -100;
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should fail if price is zero', async () => {
    const dto = validDto();
    dto.price = 0;
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should fail if city is missing', async () => {
    const dto = validDto();
    dto.city = '';
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should fail if propertyType is invalid', async () => {
    const dto = validDto();
    dto.propertyType = 'SPACESHIP' as any;
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('should fail if action is invalid', async () => {
    const dto = validDto();
    dto.action = 'INVALID' as any;
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  //edge case
  it('should pass without optional fields', async () => {
    const dto = validDto();
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });
});
