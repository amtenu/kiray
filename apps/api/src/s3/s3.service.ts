// S3 operations for Kiray

import { BadRequestException, Injectable } from '@nestjs/common';
import {
  S3Client,
  DeleteObjectCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class S3Service {
  private readonly s3Client: S3Client;
  private readonly bucketName: string;
  private readonly region: string;

  constructor() {
    this.region = process.env.AWS_REGION || 'ca-west-1';
    this.bucketName = process.env.AWS_S3_BUCKET_NAME || 'kiray-properties';

    this.s3Client = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      },
    });
  }

  // allowed types
  private readonly allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];

  validateFileType(mimeType: string): boolean {
    return this.allowedMimeTypes.includes(mimeType);
  }
  // Generates a presigned URL for direct S3 upload on frontend

  async generatePresignedUrl(
    folder: string,
    fileType: string,
  ): Promise<{ uploadUrl: string; fileKey: string }> {
    if (!this.validateFileType(fileType)) {
      throw new BadRequestException('Only jpg, png and webp allowed');
    }
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    const fileKey = `${folder}/${uuidv4()}`; // generate unique file key using uuid

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: fileKey,
      ContentType: fileType,
    });

    const uploadUrl = await getSignedUrl(this.s3Client, command, {
      expiresIn: 300, //  // generate temporary signed URL which will expire in 5 minutes if Frontend doesnt use it
    });

    return { uploadUrl, fileKey };
  }
  // delete object from s3
  async deleteFile(fileKey: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucketName,
      Key: fileKey,
    });

    await this.s3Client.send(command);
  }

  //generate cloudfront url
  getCloudFrontUrl(fileKey: string): string {
    const cloudFrontUrl = process.env.CLOUDFRONT_URL;
    return `${cloudFrontUrl}/${fileKey}`;
  }
}
