import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  Get,
  Query,
  Param,
  Patch,
  Delete,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { PropertyService } from './property.service';
import { CreatePropertyDto } from './dto/create-property.dto';
import { PropertyResponseDto } from './dto/property-response.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller('api/v1/properties')
export class PropertyController {
  constructor(private readonly propertyService: PropertyService) {}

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

  @Get()
  async findAll(
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '10',
  ) {
    return this.propertyService.findAll({
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
    });
  }

  @Get(':slug')
  async findOne(
    //:slug captures "modern-condo-abc123"
    @Param('slug') slug: string,
  ): Promise<PropertyResponseDto> {
    return this.propertyService.findOne(slug);
  }

  @UseGuards(AuthGuard)
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePropertyDto,
    @Request() req: { user: { userId: string } },
  ): Promise<PropertyResponseDto> {
    return this.propertyService.update(id, dto, req.user.userId);
  }

  @UseGuards(AuthGuard)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(
    @Param('id') id: string,
    @Request() req: { user: { userId: string } },
  ): Promise<void> {
    return await this.propertyService.remove(id, req.user.userId);
  }
}
