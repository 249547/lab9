import {
  Controller,
  BadRequestException,
  Body,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '../common/auth.guard.js';
import { ApiExceptionFilter } from '../common/api-exception.filter.js';
import { trace } from '../common/flow-trace.js';
import { CurrentUserId } from '../common/roles.decorator.js';
import { SortKeyPipe } from '../common/sort-key.pipe.js';
import type { SortKey } from '../common/sort-key.pipe.js';
import { TransformInterceptor } from '../common/transform.interceptor.js';
import { CartService } from '../cart/cart.service.js';
import { AddToCartDto } from '../cart/dto/add-to-cart.dto.js';
import { ProductsService } from '../products/products.service.js';

/**
 * JSON API. Unlike the page controllers, these handlers simply return a value:
 * the TransformInterceptor wraps it, and the ApiExceptionFilter turns errors into JSON.
 */
@Controller('api')
@UseInterceptors(TransformInterceptor)
@UseFilters(ApiExceptionFilter)
export class ApiController {
  constructor(
    private readonly products: ProductsService,
    private readonly cart: CartService,
  ) {}

  @Get('products')
  listProducts(
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('sort', SortKeyPipe) sort?: SortKey,
  ) {
    trace('CONTROLLER', 'ApiController.listProducts()');
    return this.products.findAll({ q, category, sort });
  }

  @Get('categories')
  listCategories() {
    trace('CONTROLLER', 'ApiController.listCategories()');
    return this.products.categories();
  }

  @Get('products/:id')
  async getProduct(@Param('id', ParseIntPipe) id: number) {
    trace('CONTROLLER', `ApiController.getProduct(): product ${id}`);
    const product = await this.products.findOne(id);
    if (!product) throw new NotFoundException('Product not found.');
    return product;
  }

  /** Needs a login: AuthGuard runs first, and CurrentUserId reads the id from the session. */
  @Get('cart')
  @UseGuards(AuthGuard)
  getCart(@CurrentUserId() userId: number) {
    trace('CONTROLLER', `ApiController.getCart(): user #${userId}`);
    return this.cart.getCart(userId);
  }

  @Post('cart/items')
  @UseGuards(AuthGuard)
  async addCartItem(@Body() dto: AddToCartDto, @CurrentUserId() userId: number) {
    trace('CONTROLLER', `ApiController.addCartItem(): user #${userId}, product ${dto.productId}`);
    const result = await this.cart.add(userId, dto.productId, dto.quantity ?? 1);
    if (!result.ok) throw new BadRequestException(result.message);

    return { message: result.message, cart: await this.cart.getCart(userId) };
  }
}
