// dto for Lambda webhook notification and  Lambda calls this when image processing done

import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsOptional,
  IsNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ProcessingStatus {
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export class WebhookImageProcessedDto {
  @ApiProperty({ example: 'photo-123' })
  @IsString()
  @IsNotEmpty()
  photoId!: string;

  @ApiProperty({ enum: ProcessingStatus })
  @IsEnum(ProcessingStatus)
  status!: ProcessingStatus;

  // optional fields set when APPROVED
  @ApiPropertyOptional({ example: 'thumbnails/abc-123.webp' })
  @IsOptional()
  @IsString()
  thumbnailKey?: string;

  @ApiPropertyOptional({ example: 'medium/abc-123.webp' })
  @IsOptional()
  @IsString()
  mediumKey?: string;

  //  when REJECTED
  @ApiPropertyOptional({ example: 'Explicit content detected' })
  @IsOptional()
  @IsString()
  flagReason?: string;

  @ApiPropertyOptional({ example: 0.95 })
  @IsOptional()
  @IsNumber()
  moderationScore?: number;
}
