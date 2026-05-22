/* eslint-disable @typescript-eslint/no-unsafe-assignment */
// tests for PhotoService
// ensure photo management works correctly

import { Test, TestingModule } from '@nestjs/testing';
import { PhotoService } from './photo.service';
import { PrismaService } from '../prisma/prisma.service';
import { S3Service } from '../s3/s3.service';
import { StepFunctionsService } from '../step-functions/step-functions.service';
import { PhotoUploadStatus } from '@prisma/client';

describe('PhotoService', () => {
  let service: PhotoService;

  // mock all dependencies
  const mockPrismaService = {
    property: {
      findUnique: jest.fn(),
    },
    propertyPhoto: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const mockS3Service = {
    generatePresignedUrl: jest.fn().mockResolvedValue({
      uploadUrl: 'https://s3.amazonaws.com/presigned-url',
      fileKey: 'originals/abc-123.jpg',
    }),
    deleteFile: jest.fn().mockResolvedValue(undefined),
    getCloudFrontUrl: jest
      .fn()
      .mockReturnValue('https://cdn.kiray.ca/thumbnails/abc-123.webp'),
  };

  const mockStepFunctionsService = {
    startImageProcessing: jest
      .fn()
      .mockResolvedValue(
        'arn:aws:states:ca-central-1:123:execution:kiray:test-123',
      ),
  };

  //  property with no photos
  const mockProperty = {
    id: 'property-123',
    postedById: 'user-123',
    isDeleted: false,
    propertyPhotos: [],
  };

  //mock photo record
  const mockPhoto = {
    id: 'photo-123',
    propertyId: 'property-123',
    s3Key: 'originals/abc-123.jpg',
    order: 0,
    isFeatured: true,
    status: PhotoUploadStatus.PENDING,
    property: {
      postedById: 'user-123',
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PhotoService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: S3Service, useValue: mockS3Service },
        { provide: StepFunctionsService, useValue: mockStepFunctionsService },
      ],
    }).compile();

    service = module.get<PhotoService>(PhotoService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // getUploadUrls

  describe('getUploadUrls', () => {
    const validFiles = [
      { fileName: 'photo1.jpg', fileType: 'image/jpeg', size: 1024000 },
    ];

    it('should return presigned URLs for valid files', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.propertyPhoto.create.mockResolvedValue({
        ...mockPhoto,
        id: 'photo-new-123',
      });

      const result = await service.getUploadUrls(
        'property-123',
        'user-123',
        validFiles,
      );

      expect(result).toBeDefined();
      expect(result.length).toBe(1);
      expect(result[0].uploadUrl).toBeDefined();
      expect(result[0].fileKey).toBeDefined();
      expect(result[0].photoId).toBeDefined();
    });

    // featured photo?
    it('should set first photo as featured', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.propertyPhoto.create.mockResolvedValue({
        ...mockPhoto,
        isFeatured: true,
      });

      await service.getUploadUrls('property-123', 'user-123', validFiles);

      expect(mockPrismaService.propertyPhoto.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            isFeatured: true,
          }),
        }),
      );
    });

    it('should throw 404 if property not found', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(null);

      await expect(
        service.getUploadUrls('property-123', 'user-123', validFiles),
      ).rejects.toThrow('Property not found');
    });

    it('should throw 403 if user is not owner', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue({
        ...mockProperty,
        postedById: 'different-user',
      });

      await expect(
        service.getUploadUrls('property-123', 'user-123', validFiles),
      ).rejects.toThrow('You are not authorized');
    });

    it('should throw 400 if max photos exceeded', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue({
        ...mockProperty,
        propertyPhotos: Array(10).fill({
          status: PhotoUploadStatus.APPROVED,
        }),
      });

      await expect(
        service.getUploadUrls('property-123', 'user-123', validFiles),
      ).rejects.toThrow('Maximum 10 photos allowed');
    });

    it('should throw 400 if invalid MIME type', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);

      await expect(
        service.getUploadUrls('property-123', 'user-123', [
          { fileName: 'doc.pdf', fileType: 'application/pdf', size: 1024 },
        ]),
      ).rejects.toThrow('Only jpg, png and webp allowed');
    });
  });

  describe('confirmUpload', () => {
    it('should confirm upload and start Step Functions', async () => {
      mockPrismaService.propertyPhoto.findUnique.mockResolvedValue(mockPhoto);
      mockPrismaService.propertyPhoto.update.mockResolvedValue({});

      const result = await service.confirmUpload(
        'property-123',
        'user-123',
        'photo-123',
        'originals/abc-123.jpg',
      );

      expect(result.executionArn).toBeDefined();
      expect(mockStepFunctionsService.startImageProcessing).toHaveBeenCalled();
    });

    // ❌ PHOTO NOT FOUND
    it('should throw 404 if photo not found', async () => {
      mockPrismaService.propertyPhoto.findUnique.mockResolvedValue(null);

      await expect(
        service.confirmUpload(
          'property-123',
          'user-123',
          'photo-123',
          'originals/abc-123.jpg',
        ),
      ).rejects.toThrow('Photo record not found');
    });

    it('should throw 403 if user is not owner', async () => {
      mockPrismaService.propertyPhoto.findUnique.mockResolvedValue({
        ...mockPhoto,
        property: { postedById: 'different-user' },
      });

      await expect(
        service.confirmUpload(
          'property-123',
          'user-123',
          'photo-123',
          'originals/abc-123.jpg',
        ),
      ).rejects.toThrow('Not authorized');
    });
  });

  // deletePhoto

  describe('deletePhoto', () => {
    it('should delete photo from S3 and database', async () => {
      mockPrismaService.propertyPhoto.findUnique.mockResolvedValue(mockPhoto);
      mockPrismaService.propertyPhoto.delete.mockResolvedValue({});
      mockPrismaService.propertyPhoto.findFirst.mockResolvedValue(null);

      await service.deletePhoto('property-123', 'photo-123', 'user-123');

      expect(mockS3Service.deleteFile).toHaveBeenCalledWith(mockPhoto.s3Key);
      expect(mockPrismaService.propertyPhoto.delete).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'photo-123' },
        }),
      );
    });

    it('should set next photo as featured when featured deleted', async () => {
      mockPrismaService.propertyPhoto.findUnique.mockResolvedValue({
        ...mockPhoto,
        isFeatured: true,
      });
      mockPrismaService.propertyPhoto.delete.mockResolvedValue({});
      mockPrismaService.propertyPhoto.findFirst.mockResolvedValue({
        id: 'photo-next-123',
      });
      mockPrismaService.propertyPhoto.update.mockResolvedValue({});

      await service.deletePhoto('property-123', 'photo-123', 'user-123');

      expect(mockPrismaService.propertyPhoto.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'photo-next-123' },
          data: { isFeatured: true },
        }),
      );
    });

    it('should throw 404 if photo not found', async () => {
      mockPrismaService.propertyPhoto.findUnique.mockResolvedValue(null);

      await expect(
        service.deletePhoto('property-123', 'photo-123', 'user-123'),
      ).rejects.toThrow('Photo not found');
    });

    it('should throw 403 if user is not owner', async () => {
      mockPrismaService.propertyPhoto.findUnique.mockResolvedValue({
        ...mockPhoto,
        property: { postedById: 'different-user' },
      });

      await expect(
        service.deletePhoto('property-123', 'photo-123', 'user-123'),
      ).rejects.toThrow('Not authorized to delete this photo');
    });
  });

  describe('reorderPhotos', () => {
    // ✅ HAPPY PATH
    it('should reorder photos correctly', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.propertyPhoto.update.mockResolvedValue({});

      await service.reorderPhotos('property-123', 'user-123', [
        'photo-3',
        'photo-1',
        'photo-2',
      ]);

      expect(mockPrismaService.propertyPhoto.update).toHaveBeenCalledTimes(3);
    });

    it('should set first photo as featured after reorder', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue(mockProperty);
      mockPrismaService.propertyPhoto.update.mockResolvedValue({});

      await service.reorderPhotos('property-123', 'user-123', [
        'photo-3',
        'photo-1',
      ]);

      expect(mockPrismaService.propertyPhoto.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'photo-3' },
          data: expect.objectContaining({
            isFeatured: true,
            order: 0,
          }),
        }),
      );
    });

    it('should throw 403 if user is not owner', async () => {
      mockPrismaService.property.findUnique.mockResolvedValue({
        ...mockProperty,
        postedById: 'different-user',
      });

      await expect(
        service.reorderPhotos('property-123', 'user-123', ['photo-1']),
      ).rejects.toThrow('Not authorized to reorder photos');
    });
  });

  // handleProcessingComplete

  describe('handleProcessingComplete', () => {
    it('should update photo to APPROVED with URLs', async () => {
      mockPrismaService.propertyPhoto.update.mockResolvedValue({});

      await service.handleProcessingComplete({
        photoId: 'photo-123',
        status: 'APPROVED',
        thumbnailKey: 'thumbnails/abc-123.webp',
        mediumKey: 'medium/abc-123.webp',
        moderationScore: 0.1,
      });

      expect(mockPrismaService.propertyPhoto.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'photo-123' },
          data: expect.objectContaining({
            status: PhotoUploadStatus.APPROVED,
            isModerated: true,
          }),
        }),
      );
    });

    it('should update photo to REJECTED with flag reason', async () => {
      mockPrismaService.propertyPhoto.update.mockResolvedValue({});

      await service.handleProcessingComplete({
        photoId: 'photo-123',
        status: 'REJECTED',
        flagReason: 'Explicit content detected',
        moderationScore: 0.95,
      });

      expect(mockPrismaService.propertyPhoto.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'photo-123' },
          data: expect.objectContaining({
            status: PhotoUploadStatus.REJECTED,
            isFlagged: true,
            flagReason: 'Explicit content detected',
          }),
        }),
      );
    });
  });
});
