//verify routing and auth guards work correctly
// photo controller tests

import { Test, TestingModule } from '@nestjs/testing';
import { PhotoController } from './photo.controller';
import { PhotoService } from './photo.service';
import { ProcessingStatus } from './dto/webhook-image-processed.dto';

describe('PhotoController', () => {
  let controller: PhotoController;

  const mockPhotoService = {
    getUploadUrls: jest.fn().mockResolvedValue([
      {
        uploadUrl: 'https://s3.amazonaws.com/presigned',
        fileKey: 'originals/abc-123.jpg',
        photoId: 'photo-123',
      },
    ]),
    confirmUpload: jest.fn().mockResolvedValue({
      message: 'Upload confirmed. Image processing started.',
      executionArn: 'arn:aws:states:ca-central-1:123:execution',
    }),
    deletePhoto: jest.fn().mockResolvedValue(undefined),
    reorderPhotos: jest.fn().mockResolvedValue(undefined),
    handleProcessingComplete: jest.fn().mockResolvedValue(undefined),
    getPhotos: jest.fn().mockResolvedValue([]),
  };

  const mockRequest = {
    user: { userId: 'user-123' },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PhotoController],
      providers: [
        {
          provide: PhotoService,
          useValue: mockPhotoService,
        },
      ],
    }).compile();

    controller = module.get<PhotoController>(PhotoController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // getUploadUrls
  describe('getUploadUrls', () => {
    it('should return presigned URLs', async () => {
      const dto = {
        files: [
          { fileName: 'photo.jpg', fileType: 'image/jpeg', size: 1024000 },
        ],
      };

      const result = await controller.getUploadUrls(
        'property-123',
        dto,
        mockRequest,
      );

      expect(result).toBeDefined();
      expect(result.length).toBe(1);
      expect(mockPhotoService.getUploadUrls).toHaveBeenCalledWith(
        'property-123',
        'user-123',
        dto.files,
      );
    });
  });

  describe('confirmUpload', () => {
    it('should confirm upload and return executionArn', async () => {
      const dto = {
        photoId: 'photo-123',
        fileKey: 'originals/abc-123.jpg',
      };

      const result = await controller.confirmUpload(
        'property-123',
        dto,
        mockRequest,
      );

      expect(result.executionArn).toBeDefined();
      expect(mockPhotoService.confirmUpload).toHaveBeenCalledWith(
        'property-123',
        'user-123',
        dto.photoId,
        dto.fileKey,
      );
    });
  });

  // deletePhoto
  describe('deletePhoto', () => {
    it('should delete photo successfully', async () => {
      await controller.deletePhoto('property-123', 'photo-123', mockRequest);

      expect(mockPhotoService.deletePhoto).toHaveBeenCalledWith(
        'property-123',
        'photo-123',
        'user-123',
      );
    });
  });

  // reorderPhotos
  describe('reorderPhotos', () => {
    it('should reorder photos successfully', async () => {
      const dto = {
        photoIds: ['photo-3', 'photo-1', 'photo-2'],
      };

      await controller.reorderPhotos('property-123', dto, mockRequest);

      expect(mockPhotoService.reorderPhotos).toHaveBeenCalledWith(
        'property-123',
        'user-123',
        dto.photoIds,
      );
    });
  });

  // webhook
  describe('imageProcessedWebhook', () => {
    it('should handle approved webhook', async () => {
      const dto = {
        photoId: 'photo-123',
        status: ProcessingStatus.APPROVED,
        thumbnailKey: 'thumbnails/abc-123.webp',
        mediumKey: 'medium/abc-123.webp',
        moderationScore: 0.1,
      };

      await controller.imageProcessedWebhook(dto);

      expect(mockPhotoService.handleProcessingComplete).toHaveBeenCalledWith(
        dto,
      );
    });

    it('should handle rejected webhook', async () => {
      const dto = {
        photoId: 'photo-123',
        status: ProcessingStatus.REJECTED,
        flagReason: 'Explicit content',
        moderationScore: 0.95,
      };

      await controller.imageProcessedWebhook(dto);

      expect(mockPhotoService.handleProcessingComplete).toHaveBeenCalledWith(
        dto,
      );
    });
  });

  // getPhotos
  describe('getPhotos', () => {
    it('should return photos for a property', async () => {
      const result = await controller.getPhotos('property-123');

      expect(result).toBeDefined();
      expect(mockPhotoService.getPhotos).toHaveBeenCalledWith('property-123');
    });
  });
});
