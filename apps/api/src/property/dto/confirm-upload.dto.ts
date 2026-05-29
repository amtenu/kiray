//  DTO for confirming S3 upload complete
//  tells backend which photo was uploadedand and triggers Step fsunctions processing
import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ConfirmUploadDto {
  @ApiProperty({ example: 'photo-123' })
  @IsString()
  @IsNotEmpty()
  photoId!: string;

  @ApiProperty({ example: 'originals/abc-123.jpg' })
  @IsString()
  @IsNotEmpty()
  fileKey!: string;
}
