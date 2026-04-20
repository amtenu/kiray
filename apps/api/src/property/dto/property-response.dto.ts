import {
  PropertyType,
  ActionType,
  PriceType,
  PropertyStatus,
} from '@prisma/client';

export class PropertyResponseDto {
  id!: string;
  slug!: string;
  status!: PropertyStatus;

  title!: string;
  description!: string;
  price!: number;
  priceType!: PriceType;
  address!: string;
  city!: string;
  province!: string;
  propertyType!: PropertyType;
  action!: ActionType;
  bedrooms!: number | null;
  bathrooms!: number | null;
  squareFeet!: number | null;
  photos!: string[];
  featuredImage!: string | null;
  views!: number;
  createdAt!: Date;
}
