import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module.js';
import { AdminController } from './admin.controller.js';

@Module({
  imports: [ProductsModule],
  controllers: [AdminController],
})
export class AdminModule {}
