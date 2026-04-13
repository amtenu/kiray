import { ActionType, PriceType, PropertyType } from '@prisma/client';
import { IsEnum, IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

export class CreatePropertyDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsNumber()
  @Min(1)
  price!: number;

  @IsEnum(PriceType)
  priceType!: PriceType;

  @IsString()
  @IsNotEmpty()
  address!: string;

  @IsString()
  @IsNotEmpty()
  city!: string;

  @IsString()
  @IsNotEmpty()
  province!: string;

  @IsEnum(PropertyType)
  propertyType!: PropertyType;

  @IsEnum(ActionType)
  action!: ActionType;
}
