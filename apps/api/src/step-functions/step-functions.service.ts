import { Injectable, Logger } from '@nestjs/common';
import { SFNClient, StartExecutionCommand } from '@aws-sdk/client-sfn';

export interface ImageProcessingInput {
  bucket: string;
  key: string;
  propertyId: string;
  photoId: string;
  userId: string;
}

@Injectable()
export class StepFunctionsService {
  private readonly logger = new Logger(StepFunctionsService.name);
  private readonly sfnClient: SFNClient;
  private readonly stateMachineArn: string;

  constructor() {
    this.sfnClient = new SFNClient({
      region: process.env.AWS_REGION || 'ca-central-1',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      },
    });

    this.stateMachineArn = process.env.IMAGE_PROCESSING_STATE_MACHINE_ARN || '';
  }

  async startImageProcessing(input: ImageProcessingInput): Promise<string> {
    this.logger.log(`Starting image processing for photo ${input.photoId}`);

    const command = new StartExecutionCommand({
      stateMachineArn: this.stateMachineArn,
      name: `kiray-image-${input.photoId}`,
      input: JSON.stringify(input),
    });

    const response = await this.sfnClient.send(command);

    this.logger.log(
      `Step Functions execution started: ${response.executionArn}`,
    );

    return response.executionArn ?? '';
  }
}
