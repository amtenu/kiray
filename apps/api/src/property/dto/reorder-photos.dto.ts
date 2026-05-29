// DTO for reordering property photos and Validates ordered array of photo IDs
//        first id becomes featured image
import { IsArray, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ReorderPhotosDto {
  @ApiProperty({
    example: ['photo-3', 'photo-1', 'photo-2'],
    description:
      'Photo IDs in desired display order. First ID becomes featured image.',
  })
  @IsArray()
  @IsString({ each: true })
  photoIds!: string[];
}
