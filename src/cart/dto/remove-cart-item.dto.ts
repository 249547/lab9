import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class RemoveCartItemDto {
  @Type(() => Number)
  @IsInt({ message: 'That item is not in your cart.' })
  @Min(1, { message: 'That item is not in your cart.' })
  itemId: number;
}
