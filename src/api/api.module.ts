import { Module } from '@nestjs/common';
import { CartModule } from '../cart/cart.module.js';
import { ProductsModule } from '../products/products.module.js';
import { ApiController } from './api.controller.js';

@Module({
  imports: [ProductsModule, CartModule],
  controllers: [ApiController],
})
export class ApiModule {}
