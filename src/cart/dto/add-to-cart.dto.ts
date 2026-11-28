import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class AddToCartDto {
  @Type(() => Number)
  @IsInt({ message: 'Choose a product to add.' })
  @Min(1, { message: 'Choose a product to add.' })
  productId: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Quantity must be a whole number.' })
  @Min(1, { message: 'Quantity must be at least 1.' })
  @Max(20, { message: 'You can add up to 20 of one product at a time.' })
  quantity?: number;

  /** Page to return to after adding. Checked again with safePath() in the controller. */
  @IsOptional()
  @IsString()
  returnTo?: string;
}
