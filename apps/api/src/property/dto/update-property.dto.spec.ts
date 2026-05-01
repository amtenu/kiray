import { validate } from 'class-validator';
import { UpdatePropertyDto } from './update-property.dto';

describe('UpdatePropertyDto', () => {
  // empty object is valid
  it('should pass with no fields (all optional)', async () => {
    const dto = new UpdatePropertyDto();
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  //  only price updated
  it('should pass with only price provided', async () => {
    const dto = new UpdatePropertyDto();
    dto.price = 500000;
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  // updated only title
  it('should pass with only title provided', async () => {
    const dto = new UpdatePropertyDto();
    dto.title = 'Updated Condo Title';
    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  // invalid price
  it('should fail if price is negative', async () => {
    const dto = new UpdatePropertyDto();
    dto.price = -100;
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });

  //  invalid propertyType
  it('should fail if propertyType is invalid', async () => {
    const dto = new UpdatePropertyDto();
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    (dto as any).propertyType = 'INVALID';
    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
  });
});
