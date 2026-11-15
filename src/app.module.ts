import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module.js';
import { CartModule } from './cart/cart.module.js';
import { CsrfGuard } from './common/csrf.guard.js';
import { ViewExceptionFilter } from './common/view-exception.filter.js';
import { OrdersModule } from './orders/orders.module.js';
import { ProductsModule } from './products/products.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { UsersModule } from './users/users.module.js';

const dbPath = process.env.DB_PATH ?? join(process.cwd(), 'data', 'store.db');
mkdirSync(dirname(dbPath), { recursive: true });

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: dbPath,
      autoLoadEntities: true,
      // Creates and updates tables automatically. Switch to migrations before production use.
      synchronize: true,
    }),
    UsersModule,
    AuthModule,
    ProductsModule,
    ReviewsModule,
    CartModule,
    OrdersModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: CsrfGuard },
    { provide: APP_FILTER, useClass: ViewExceptionFilter },
  ],
})
export class AppModule {}
