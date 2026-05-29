// DTO for requesting presigned upload urls which validates files before generating S3 urls
import { IsArray, IsNumber, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class FileMetaDto {
  @ApiProperty({ example: 'living-room.jpg' })
  @IsString()
  fileName!: string;

  @ApiProperty({ example: 'image/jpeg' })
  @IsString()
  fileType!: string;

  @ApiProperty({ example: 1024000 })
  @IsNumber()
  size!: number;
}

export class UploadUrlsDto {
  // batch upload multiple photos at onces 10 enforced in service
  @ApiProperty({ type: [FileMetaDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FileMetaDto)
  files!: FileMetaDto[];
}
