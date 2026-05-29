/* eslint-disable @typescript-eslint/no-unsafe-assignment */
//  Tests for S3Service

import { Test, TestingModule } from '@nestjs/testing';
import { S3Service } from './s3.service';

// mock AWS S3 Client

jest.mock('@aws-sdk/client-s3');
jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest
    .fn()
    .mockResolvedValue(
      'https://kiray-properties.s3.ca-west-1.amazonaws.com/originals/abc123?X-Amz-Signature=xxx',
    ),
}));

describe('S3Service', () => {
  let service: S3Service;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [S3Service],
    }).compile();

    service = module.get<S3Service>(S3Service);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generatePresignedUrl', () => {
    it('should return a valid upload URL and file key', async () => {
      const result = await service.generatePresignedUrl(
        'originals',
        'image/jpeg',
      );

      expect(result.uploadUrl).toBeDefined();
      expect(result.fileKey).toBeDefined();
      expect(result.uploadUrl).toContain('https://');
      expect(result.fileKey).toContain('originals/');
    });

    it('should generate unique file key each time', async () => {
      const result1 = await service.generatePresignedUrl(
        'originals',
        'image/jpeg',
      );
      const result2 = await service.generatePresignedUrl(
        'originals',
        'image/jpeg',
      );

      expect(result1.fileKey).not.toBe(result2.fileKey);
    });

    it('should accept image/jpeg', async () => {
      const result = await service.generatePresignedUrl(
        'originals',
        'image/jpeg',
      );
      expect(result.uploadUrl).toBeDefined();
    });

    it('should accept image/png', async () => {
      const result = await service.generatePresignedUrl(
        'originals',
        'image/png',
      );
      expect(result.uploadUrl).toBeDefined();
    });

    it('should accept image/webp', async () => {
      const result = await service.generatePresignedUrl(
        'originals',
        'image/webp',
      );
      expect(result.uploadUrl).toBeDefined();
    });

    // invalid mime types
    it('should reject invalid file types', async () => {
      await expect(
        service.generatePresignedUrl('originals', 'application/pdf'),
      ).rejects.toThrow('Only jpg, png and webp allowed');
    });

    it('should reject video files', async () => {
      await expect(
        service.generatePresignedUrl('originals', 'video/mp4'),
      ).rejects.toThrow('Only jpg, png and webp allowed');
    });

    it('should reject executable files', async () => {
      await expect(
        service.generatePresignedUrl('originals', 'application/exe'),
      ).rejects.toThrow('Only jpg, png and webp allowed');
    });
  });

  describe('getCloudFrontUrl', () => {
    it('should return correct CloudFront URL', () => {
      process.env.CLOUDFRONT_URL = 'https://cdn.kiray.ca';
      const url = service.getCloudFrontUrl('originals/abc123.jpg');
      expect(url).toBe('https://cdn.kiray.ca/originals/abc123.jpg');
    });

    it('should handle thumbnail folder', () => {
      process.env.CLOUDFRONT_URL = 'https://cdn.kiray.ca';
      const url = service.getCloudFrontUrl('thumbnails/abc123.webp');
      expect(url).toBe('https://cdn.kiray.ca/thumbnails/abc123.webp');
    });
  });

  describe('validateFileType', () => {
    it('should allow image/jpeg', () => {
      expect(service.validateFileType('image/jpeg')).toBe(true);
    });

    it('should allow image/png', () => {
      expect(service.validateFileType('image/png')).toBe(true);
    });

    it('should allow image/webp', () => {
      expect(service.validateFileType('image/webp')).toBe(true);
    });

    it('should reject application/pdf', () => {
      expect(service.validateFileType('application/pdf')).toBe(false);
    });

    it('should reject video/mp4', () => {
      expect(service.validateFileType('video/mp4')).toBe(false);
    });

    it('should reject text/html', () => {
      expect(service.validateFileType('text/html')).toBe(false);
    });
  });
});
