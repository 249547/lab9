import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class UpdateCartItemDto {
  @Type(() => Number)
  @IsInt({ message: 'That item is not in your cart.' })
  @Min(1, { message: 'That item is not in your cart.' })
  itemId: number;

  /** 0 removes the item. */
  @Type(() => Number)
  @IsInt({ message: 'Enter a whole number for the quantity.' })
  @Min(0, { message: 'Quantity cannot be negative.' })
  @Max(100, { message: 'Enter a quantity of 100 or less.' })
  quantity: number;
}
