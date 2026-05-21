/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
// Tests for StepFunctionsService

import { Test, TestingModule } from '@nestjs/testing';
import { StepFunctionsService } from './step-functions.service';
// No real AWS calls in tests
jest.mock('@aws-sdk/client-sfn', () => ({
  SFNClient: jest.fn().mockImplementation(() => ({
    send: jest.fn().mockResolvedValue({
      executionArn: 'arn:aws:states:ca-central-1:123:execution:kiray:test-123',
    }),
  })),
  StartExecutionCommand: jest.fn(),
}));

describe('StepFunctionsService', () => {
  let service: StepFunctionsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [StepFunctionsService],
    }).compile();

    service = module.get<StepFunctionsService>(StepFunctionsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('startImageProcessing', () => {
    it('should start Step Functions execution', async () => {
      const input = {
        bucket: 'kiray-properties-v1',
        key: 'originals/abc-123.jpg',
        propertyId: 'property-123',
        photoId: 'photo-123',
        userId: 'user-123',
      };

      const result = await service.startImageProcessing(input);

      expect(result).toBeDefined();
      expect(result).toContain('arn:aws:states');
    });

    it('should return execution ARN', async () => {
      const input = {
        bucket: 'kiray-properties-v1',
        key: 'originals/abc-123.jpg',
        propertyId: 'property-123',
        photoId: 'photo-123',
        userId: 'user-123',
      };

      const result = await service.startImageProcessing(input);
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });
  });
});
