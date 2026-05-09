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
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { SearchPropertyDto } from './dto/search-property.dto';

@ApiTags('Properties') //all property endpoints grouped
@Controller('api/v1/properties')
export class PropertyController {
  constructor(private readonly propertyService: PropertyService) {}

  @ApiOperation({ summary: 'Create a new property listing' })
  @ApiResponse({
    status: 201,
    description: 'Property created successfully',
    type: PropertyResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid input or price out of range',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiBearerAuth()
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

  @ApiOperation({ summary: 'Get all published properties' })
  @ApiResponse({ status: 200, description: 'Returns paginated properties' })
  @ApiQuery({ name: 'page', required: false, example: 1 })
  @ApiQuery({ name: 'limit', required: false, example: 10 })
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
  @ApiOperation({ summary: 'Search properties with filters' })
  @ApiResponse({ status: 200, description: 'Returns filtered properties' })
  @Get('search')
  async search(@Query() dto: SearchPropertyDto) {
    return this.propertyService.search(dto);
  }
  @ApiOperation({ summary: 'Get a property by slug' })
  @ApiResponse({
    status: 200,
    description: 'Returns property details',
    type: PropertyResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Property not found' })
  @ApiParam({ name: 'slug', example: 'modern-condo-Beddington' })
  @Get(':slug')
  async findOne(
    //:slug captures "modern-condo-abc123"
    @Param('slug') slug: string,
  ): Promise<PropertyResponseDto> {
    return this.propertyService.findOne(slug);
  }

  @ApiOperation({ summary: 'Update a property listing' })
  @ApiResponse({
    status: 200,
    description: 'Property updated successfully',
    type: PropertyResponseDto,
  })
  @ApiResponse({ status: 403, description: 'Not authorized to update' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  @ApiBearerAuth()
  @ApiParam({ name: 'id', example: 'cmod0k9y40000xbm2rpvv3c2v' })
  @UseGuards(AuthGuard)
  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePropertyDto,
    @Request() req: { user: { userId: string } },
  ): Promise<PropertyResponseDto> {
    return this.propertyService.update(id, dto, req.user.userId);
  }

  @ApiOperation({ summary: 'Delete a property listing' })
  @ApiResponse({ status: 204, description: 'Property deleted successfully' })
  @ApiResponse({ status: 403, description: 'Not authorized to delete' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  @ApiBearerAuth()
  @ApiParam({ name: 'id', example: 'cmod0k9y40000xbm2rpvv3c2v' })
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
