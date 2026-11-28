import { Body, Controller, Param, ParseIntPipe, Post, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '../common/auth.guard.js';
import { flash } from '../common/flash.js';
import { trace } from '../common/flow-trace.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { ReviewsService } from './reviews.service.js';

@Controller('products/:id/reviews')
@UseGuards(AuthGuard)
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post()
  async create(
    @Param('id', ParseIntPipe) productId: number,
    @Body() dto: CreateReviewDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const userId = req.session.userId;
    if (!userId) throw new UnauthorizedException();

    trace('CONTROLLER', `ReviewsController.create(): product ${productId}, rating ${dto.rating}`);
    const result = await this.reviews.save(userId, productId, dto);
    if (result.ok) {
      flash(req, 'success', result.updated ? 'Review updated.' : 'Thanks, your review is posted.');
    } else {
      flash(req, 'error', result.message);
    }
    res.redirect(`/products/${productId}#reviews`);
  }
}
