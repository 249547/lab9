import { Body, Controller, Get, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '../common/auth.guard.js';
import { flash } from '../common/flash.js';
import { trace } from '../common/flow-trace.js';
import { Roles } from '../common/roles.decorator.js';
import { CreateProductDto } from '../products/dto/create-product.dto.js';
import { ProductsService } from '../products/products.service.js';

/**
 * Store admin pages.
 * @Roles('admin') is read by the global RolesGuard; AuthGuard on the class makes sure
 * a login exists. Both must pass before any handler here runs.
 */
@Controller('admin/products')
@Roles('admin')
@UseGuards(AuthGuard)
export class AdminController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  async list(@Res() res: Response) {
    trace('CONTROLLER', 'AdminController.list(): showing all products');
    res.render('admin-products', {
      title: 'Manage products',
      products: await this.products.findAll({}),
    });
  }

  @Post()
  async create(@Body() dto: CreateProductDto, @Req() req: Request, @Res() res: Response) {
    trace('CONTROLLER', `AdminController.create(): "${dto.name}" at $${dto.price}`);
    const product = await this.products.create(dto);
    flash(req, 'success', `${product.name} added to the store.`);
    res.redirect('/admin/products');
  }
}
