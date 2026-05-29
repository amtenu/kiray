/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
// tests for StepFunctionsService verify workflow triggers correctly

import { Test, TestingModule } from '@nestjs/testing';
import { StepFunctionsService } from './step-functions.service';

//  Mock AWS Step functions  :- No real AWS calls in tests
jest.mock('@aws-sdk/client-sfn', () => ({
  SFNClient: jest.fn().mockImplementation(() => ({
    send: jest.fn().mockResolvedValue({
      executionArn: 'arn:aws:states:ca-central-1:123:execution:kiray:test-123',
    }),
  })),
  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  StartExecutionCommand: jest.fn().mockImplementation((input) => input),
}));

describe('StepFunctionsService', () => {
  let service: StepFunctionsService;

  const validInput = {
    bucket: 'kiray-properties-v1',
    key: 'originals/abc-123.jpg',
    propertyId: 'property-123',
    photoId: 'photo-123',
    userId: 'user-123',
  };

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
    it('should start execution successfully', async () => {
      const result = await service.startImageProcessing(validInput);
      expect(result).toBeDefined();
      expect(result).toContain('arn:aws:states');
    });

    // returns excution arn
    it('should return execution ARN as string', async () => {
      const result = await service.startImageProcessing(validInput);
      expect(typeof result).toBe('string');
      expect(result.length).toBeGreaterThan(0);
    });

    // unique excution name
    it('should use photoId in execution name', async () => {
      await service.startImageProcessing(validInput);

      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { StartExecutionCommand } = require('@aws-sdk/client-sfn');
      expect(StartExecutionCommand).toHaveBeenCalledWith(
        expect.objectContaining({
          name: `kiray-image-${validInput.photoId}`,
        }),
      );
    });

    it('should pass correct input to Step Functions', async () => {
      await service.startImageProcessing(validInput);

      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { StartExecutionCommand } = require('@aws-sdk/client-sfn');
      expect(StartExecutionCommand).toHaveBeenCalledWith(
        expect.objectContaining({
          input: JSON.stringify(validInput),
        }),
      );
    });

    //  AWS throws error
    it('should propagate AWS errors', async () => {
      // override send mock for this test only
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { SFNClient } = require('@aws-sdk/client-sfn');
      SFNClient.mockImplementationOnce(() => ({
        send: jest
          .fn()
          .mockRejectedValueOnce(new Error('AWS Step Functions unavailable')),
      }));

      // recreate service with new mock
      const module: TestingModule = await Test.createTestingModule({
        providers: [StepFunctionsService],
      }).compile();

      const failingService =
        module.get<StepFunctionsService>(StepFunctionsService);

      await expect(
        failingService.startImageProcessing(validInput),
      ).rejects.toThrow('AWS Step Functions unavailable');
    });

    it('should return empty string if no executionArn', async () => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { SFNClient } = require('@aws-sdk/client-sfn');
      SFNClient.mockImplementationOnce(() => ({
        send: jest.fn().mockResolvedValueOnce({
          executionArn: undefined,
        }),
      }));

      const module: TestingModule = await Test.createTestingModule({
        providers: [StepFunctionsService],
      }).compile();

      const emptyService =
        module.get<StepFunctionsService>(StepFunctionsService);

      const result = await emptyService.startImageProcessing(validInput);
      expect(result).toBe('');
    });
  });
});
