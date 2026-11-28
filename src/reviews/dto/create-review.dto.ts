import { Type } from 'class-transformer';
import { IsInt, IsString, Length, Max, Min } from 'class-validator';

export class CreateReviewDto {
  @Type(() => Number)
  @IsInt({ message: 'Choose a rating from 1 to 5 stars.' })
  @Min(1, { message: 'Choose a rating from 1 to 5 stars.' })
  @Max(5, { message: 'Choose a rating from 1 to 5 stars.' })
  rating: number;

  @IsString({ message: 'Write at least a few words about the product.' })
  @Length(3, 1000, { message: 'Write between 3 and 1,000 characters about the product.' })
  comment: string;
}
