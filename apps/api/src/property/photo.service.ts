// This service manages property photos in database
// by separating photo bussiness logic from
// S3 and Step Functions concerns
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';
import { StepFunctionsService } from '../step-functions/step-functions.service';
import { PhotoUploadStatus } from '@prisma/client';

const MAX_PHOTOS_PER_PROPERTY = 10; //prevents abuse storage cost control

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Injectable()
export class PhotoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3Service: S3Service,
    private readonly stepFunctionsService: StepFunctionsService,
  ) {}

  /**
   * Gets all approved photos for a property
   * @param propertyId - Property ID
   */
  async getPhotos(propertyId: string) {
    return this.prisma.propertyPhoto.findMany({
      where: {
        propertyId,
        status: PhotoUploadStatus.APPROVED,
      },
      orderBy: { order: 'asc' },
      select: {
        id: true,
        url: true,
        thumbnailUrl: true,
        mediumUrl: true,
        order: true,
        isFeatured: true,
        size: true,
        mimeType: true,
        uploadedAt: true,
      },
    });
  }

  async getUploadUrls(
    propertyId: string,
    userId: string,
    files: { fileName: string; fileType: string; size: number }[],
  ): Promise<{ uploadUrl: string; fileKey: string; photoId: string }[]> {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
      include: { propertyPhotos: true },
    });

    if (!property || property.isDeleted) {
      throw new NotFoundException('Property not found');
    }

    if (property.postedById !== userId) {
      throw new ForbiddenException(
        'You are not authorized to upload photos to this property',
      );
    }

    // check max photos limit
    const existingPhotos = property.propertyPhotos.filter(
      (p) =>
        p.status !== PhotoUploadStatus.REJECTED &&
        p.status !== PhotoUploadStatus.FAILED,
    ).length;

    if (existingPhotos + files.length > MAX_PHOTOS_PER_PROPERTY) {
      throw new BadRequestException(
        `Maximum ${MAX_PHOTOS_PER_PROPERTY} photos allowed per property. 
         You have ${existingPhotos} and are trying to add ${files.length}.`,
      );
    }

    for (const file of files) {
      if (!ALLOWED_MIME_TYPES.includes(file.fileType)) {
        throw new BadRequestException('Only jpg, png and webp allowed');
      }
    }

    // generate presigned urls and create photo records
    const results = await Promise.all(
      files.map(async (file, index) => {
        const { uploadUrl, fileKey } =
          await this.s3Service.generatePresignedUrl('originals', file.fileType);

        // create photo record in database
        const photo = await this.prisma.propertyPhoto.create({
          data: {
            propertyId,
            s3Key: fileKey,
            size: file.size,
            mimeType: file.fileType,
            status: PhotoUploadStatus.PENDING,
            order: existingPhotos + index,
            // make first photo featured automatically
            isFeatured: existingPhotos === 0 && index === 0,
          },
        });

        return {
          uploadUrl,
          fileKey,
          photoId: photo.id,
        };
      }),
    );

    return results;
  }

  async confirmUpload(
    propertyId: string,
    userId: string,
    photoId: string,
    fileKey: string,
  ): Promise<{ message: string; executionArn: string }> {
    const photo = await this.prisma.propertyPhoto.findUnique({
      where: { id: photoId },
      include: { property: true },
    });

    if (!photo) {
      throw new NotFoundException('Photo record not found');
    }

    if (photo.property.postedById !== userId) {
      throw new ForbiddenException('Not authorized');
    }

    // update  status to UPLOADING
    await this.prisma.propertyPhoto.update({
      where: { id: photoId },
      data: { status: PhotoUploadStatus.UPLOADING },
    });

    // Start of  Step Functions workflow to trigger image processing pipleline

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
    const executionArn = await this.stepFunctionsService.startImageProcessing({
      bucket: process.env.AWS_S3_BUCKET_NAME || 'kiray-properties-v1',
      key: fileKey,
      propertyId,
      photoId,
      userId,
    });

    // Step 5 - Update status to PROCESSING
    await this.prisma.propertyPhoto.update({
      where: { id: photoId },
      data: { status: PhotoUploadStatus.PROCESSING },
    });

    return {
      message: 'Upload confirmed. Image processing started.',
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      executionArn,
    };
  }

  //dephlet photo from s3 and database
  async deletePhoto(
    propertyId: string,
    photoId: string,
    userId: string,
  ): Promise<void> {
    const photo = await this.prisma.propertyPhoto.findUnique({
      where: { id: photoId },
      include: { property: true },
    });

    if (!photo) {
      throw new NotFoundException('Photo not found');
    }

    if (photo.property.postedById !== userId) {
      throw new ForbiddenException('Not authorized to delete this photo');
    }

    await this.s3Service.deleteFile(photo.s3Key);

    await this.prisma.propertyPhoto.delete({
      where: { id: photoId },
    });

    if (photo.isFeatured) {
      const nextPhoto = await this.prisma.propertyPhoto.findFirst({
        where: {
          propertyId,
          status: PhotoUploadStatus.APPROVED,
        },
        orderBy: { order: 'asc' },
      });

      if (nextPhoto) {
        await this.prisma.propertyPhoto.update({
          where: { id: nextPhoto.id },
          data: { isFeatured: true },
        });
      }
    }
  }

  async reorderPhotos(
    propertyId: string,
    userId: string,
    photoIds: string[],
  ): Promise<void> {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property || property.postedById !== userId) {
      throw new ForbiddenException('Not authorized to reorder photos');
    }

    await Promise.all(
      photoIds.map(async (photoId, index) => {
        await this.prisma.propertyPhoto.update({
          where: { id: photoId },
          data: {
            order: index,
            isFeatured: index === 0,
          },
        });
      }),
    );
  }

  /**
   * Webhook handler for Step Functions completion
   * Called by Lambda when processing is done
   */
  async handleProcessingComplete(data: {
    photoId: string;
    status: 'APPROVED' | 'REJECTED';
    thumbnailKey?: string;
    mediumKey?: string;
    flagReason?: string;
    moderationScore?: number;
  }): Promise<void> {
    if (data.status === 'APPROVED') {
      await this.prisma.propertyPhoto.update({
        where: { id: data.photoId },
        data: {
          status: PhotoUploadStatus.APPROVED,
          thumbnailUrl: data.thumbnailKey
            ? this.s3Service.getCloudFrontUrl(data.thumbnailKey)
            : null,
          mediumUrl: data.mediumKey
            ? this.s3Service.getCloudFrontUrl(data.mediumKey)
            : null,
          isModerated: true,
          moderationScore: data.moderationScore,
          uploadedAt: new Date(),
        },
      });
    }

    if (data.status === 'REJECTED') {
      await this.prisma.propertyPhoto.update({
        where: { id: data.photoId },
        data: {
          status: PhotoUploadStatus.REJECTED,
          isModerated: true,
          isFlagged: true,
          flagReason: data.flagReason,
          moderationScore: data.moderationScore,
        },
      });
    }
  }
}
