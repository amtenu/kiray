import { PartialType } from '@nestjs/swagger';
import { CreatePropertyDto } from './create-property.dto';

// takes CreatePropertyDto and makes every field  in it optional
// inherits all validation decorators automatically
// eslint-disable-next-line @typescript-eslint/no-unsafe-call
export class UpdatePropertyDto extends PartialType(CreatePropertyDto) {}
