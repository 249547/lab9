import { Type } from 'class-transformer';
import { IsHexColor, IsInt, IsNumber, IsString, Length, Max, Min } from 'class-validator';

export class CreateProductDto {
  @IsString()
  @Length(2, 80, { message: 'Product name must be 2 to 80 characters.' })
  name: string;

  @IsString()
  @Length(10, 500, { message: 'Description must be 10 to 500 characters.' })
  description: string;

  /** Price in dollars, converted to cents by the service. */
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Enter a price with at most 2 decimal places.' })
  @Min(0.5, { message: 'Price must be at least $0.50.' })
  @Max(100000, { message: 'Price must be $100,000 or less.' })
  price: number;

  @IsString()
  @Length(2, 30, { message: 'Category must be 2 to 30 characters.' })
  category: string;

  @Type(() => Number)
  @IsInt({ message: 'Stock must be a whole number.' })
  @Min(0, { message: 'Stock cannot be negative.' })
  @Max(100000, { message: 'Stock must be 100,000 or less.' })
  stock: number;

  @IsString()
  @Length(1, 8, { message: 'Use a single emoji for the product tile.' })
  emoji: string;

  @IsHexColor({ message: 'Tile colour must be a hex value such as #C9D8F0.' })
  color: string;
}
