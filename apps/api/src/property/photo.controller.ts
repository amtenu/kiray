// all HTTP requests for photo management

import {
  Controller,
  Post,
  Delete,
  Patch,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { PhotoService } from './photo.service';
import { AuthGuard } from '../auth/auth.guard';
import { UploadUrlsDto } from './dto/upload-urls.dto';
import { ConfirmUploadDto } from './dto/confirm-upload.dto';
import { ReorderPhotosDto } from './dto/reorder-photos.dto';
import { WebhookImageProcessedDto } from './dto/webhook-image-processed.dto';
import { WebhookGuard } from './webhook.guard';

@ApiTags('Property Photos')
@Controller('api/v1/properties')
export class PhotoController {
  constructor(private readonly photoService: PhotoService) {}

  // get all photos
  @ApiOperation({ summary: 'Get all photos for a property' })
  @ApiResponse({ status: 200, description: 'Returns all photos' })
  @ApiParam({ name: 'id', description: 'Property ID' })
  // visitors can view property photos
  @Get(':id/photos')
  async getPhotos(@Param('id') propertyId: string) {
    return this.photoService.getPhotos(propertyId);
  }

  // get pre-signed urls
  @ApiOperation({ summary: 'Get presigned URLs for batch photo upload' })
  @ApiResponse({ status: 201, description: 'Returns presigned URLs' })
  @ApiResponse({
    status: 400,
    description: 'Invalid file type or max photos exceeded',
  })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  @ApiResponse({ status: 404, description: 'Property not found' })
  @ApiBearerAuth()
  @ApiParam({ name: 'id', description: 'Property ID' })
  @UseGuards(AuthGuard)
  @Post(':id/upload-urls')
  async getUploadUrls(
    @Param('id') propertyId: string,
    @Body() dto: UploadUrlsDto,
    @Request() req: { user: { userId: string } },
  ) {
    return this.photoService.getUploadUrls(
      propertyId,
      req.user.userId,
      dto.files,
    );
  }

  // confirmation
  @ApiOperation({ summary: 'Confirm upload and start image processing' })
  @ApiResponse({ status: 201, description: 'Processing started' })
  @ApiResponse({ status: 404, description: 'Photo not found' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  @ApiBearerAuth()
  @ApiParam({ name: 'id', description: 'Property ID' })
  @UseGuards(AuthGuard)
  @Post(':id/confirm-upload')
  async confirmUpload(
    @Param('id') propertyId: string,
    @Body() dto: ConfirmUploadDto,
    @Request() req: { user: { userId: string } },
  ) {
    return this.photoService.confirmUpload(
      propertyId,
      req.user.userId,
      dto.photoId,
      dto.fileKey,
    );
  }

  // delete
  @ApiOperation({ summary: 'Delete a property photo' })
  @ApiResponse({ status: 204, description: 'Photo deleted' })
  @ApiResponse({ status: 404, description: 'Photo not found' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  @ApiBearerAuth()
  @ApiParam({ name: 'id', description: 'Property ID' })
  @ApiParam({ name: 'photoId', description: 'Photo ID' })
  @UseGuards(AuthGuard)
  @Delete(':id/photos/:photoId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deletePhoto(
    @Param('id') propertyId: string,
    @Param('photoId') photoId: string,
    @Request() req: { user: { userId: string } },
  ): Promise<void> {
    return this.photoService.deletePhoto(propertyId, photoId, req.user.userId);
  }

  // reorder
  @ApiOperation({ summary: 'Reorder property photos' })
  @ApiResponse({ status: 200, description: 'Photos reordered' })
  @ApiResponse({ status: 403, description: 'Not authorized' })
  @ApiBearerAuth()
  @ApiParam({ name: 'id', description: 'Property ID' })
  @UseGuards(AuthGuard)
  @Patch(':id/photos/reorder')
  async reorderPhotos(
    @Param('id') propertyId: string,
    @Body() dto: ReorderPhotosDto,
    @Request() req: { user: { userId: string } },
  ): Promise<void> {
    return this.photoService.reorderPhotos(
      propertyId,
      req.user.userId,
      dto.photoIds,
    );
  }

  //webhook - Lambda callback

  @ApiOperation({ summary: 'Webhook for Lambda image processing callback' })
  @ApiResponse({ status: 200, description: 'Webhook processed' })
  //  no auth guard - called by Lambda ,it uses secret key not JWT
  @Post('webhook/image-processed')
  @UseGuards(WebhookGuard)
  @HttpCode(HttpStatus.OK)
  async imageProcessedWebhook(
    @Body() dto: WebhookImageProcessedDto,
  ): Promise<void> {
    return this.photoService.handleProcessingComplete({
      photoId: dto.photoId,
      status: dto.status,
      thumbnailKey: dto.thumbnailKey,
      mediumKey: dto.mediumKey,
      flagReason: dto.flagReason,
      moderationScore: dto.moderationScore,
    });
  }
}
