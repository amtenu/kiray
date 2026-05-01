import { ApiProperty } from '@nestjs/swagger';
import { ActionType, PriceType, PropertyType } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

export class CreatePropertyDto {
  @ApiProperty({ example: 'The Skyview Penthouse' })
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiProperty({
    example:
      'An expansive 2-bedroom corner suite located in the heart of Beltline',
  })
  @IsString()
  @IsNotEmpty()
  description!: string;

  @ApiProperty({ example: 450000, minimum: 10000, maximum: 50000000 })
  @IsNumber()
  @Min(1)
  price!: number;

  @ApiProperty({ example: 450000, minimum: 10000, maximum: 50000000 })
  @IsEnum(PriceType)
  priceType!: PriceType;

  @ApiProperty({ example: '123 Main St SW' })
  @IsString()
  @IsNotEmpty()
  address!: string;

  @ApiProperty({ example: 'Calgary' })
  @IsString()
  @IsNotEmpty()
  city!: string;

  @ApiProperty({ example: 'AB' })
  @IsString()
  @IsNotEmpty()
  province!: string;

  @ApiProperty({ enum: PropertyType, example: PropertyType.CONDO })
  @IsEnum(PropertyType)
  propertyType!: PropertyType;

  @ApiProperty({ enum: ActionType, example: ActionType.SELL })
  @IsEnum(ActionType)
  action!: ActionType;
}
