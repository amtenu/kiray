import { Controller, Post, Body, UseGuards, Request } from '@nestjs/common';
import { PropertyService } from './property.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertyResponseDto } from './dto/property-response.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller('api/v1/properties')
export class PropertyController {
  constructor(private readonly propertyService: PropertyService) {}

  /**
   * Creates a new property listing
   * POST /api/v1/properties
   */
  // @UseGuards checks JWT token
  //Only authenticated users can create listings
  @UseGuards(AuthGuard)
  @Post()
  async create(
    @Body() dto: CreatePropertyDto,

    @Request() req: { user: { userId: string } },
  ): Promise<PropertyResponseDto> {
    return this.propertyService.create(dto, req.user.userId);
  }
}
