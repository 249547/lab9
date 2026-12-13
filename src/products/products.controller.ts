import { Controller, Get, NotFoundException, Param, ParseIntPipe, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { trace } from '../common/flow-trace.js';
import { SortKeyPipe } from '../common/sort-key.pipe.js';
import type { SortKey } from '../common/sort-key.pipe.js';
import { ReviewsService } from '../reviews/reviews.service.js';
import { ProductsService } from './products.service.js';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name' },
];

@Controller()
export class ProductsController {
  constructor(
    private readonly products: ProductsService,
    private readonly reviews: ReviewsService,
  ) {}

  /** Home page: hero section plus the product listing. */
  @Get()
  async home(
    @Res() res: Response,
    @Query('q') q?: string,
    @Query('category') category?: string,
    @Query('sort', SortKeyPipe) sortKey: SortKey = 'featured',
  ) {
    trace('CONTROLLER', 'ProductsController.home(): building the home page');
    const query = typeof q === 'string' ? q.trim().slice(0, 80) : '';
    const activeCategory = typeof category === 'string' ? category : '';

    const [list, catalogProducts, categoryNames] = await Promise.all([
      this.products.findAll({ q: query, category: activeCategory, sort: sortKey }),
      this.products.findAll({}),
      this.products.categories(),
    ]);

    // Category links keep the current search and sort, and jump back to the listing.
    const hrefFor = (cat: string) => {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      if (cat) params.set('category', cat);
      if (sortKey !== 'featured') params.set('sort', sortKey);
      const qs = params.toString();
      return `/${qs ? `?${qs}` : ''}#products`;
    };

    res.render('home', {
      title: 'Shop everyday goods',
      products: list,
      catalogPayload: {
        products: catalogProducts.map(
          ({ id, name, description, priceCents, category, stock, emoji, color, avgRating, reviewCount }) => ({
            id,
            name,
            description,
            priceCents,
            category,
            stock,
            emoji,
            color,
            avgRating,
            reviewCount,
          }),
        ),
        categories: categoryNames,
        filters: { q: query, category: activeCategory, sort: sortKey },
      },
      allHref: hrefFor(''),
      categories: categoryNames.map((name) => ({ name, active: name === activeCategory, href: hrefFor(name) })),
      sortOptions: SORT_OPTIONS,
      filters: { q: query, category: activeCategory, sort: sortKey },
      isFiltered: Boolean(query || activeCategory),
    });
  }

  @Get('products/:id')
  async detail(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    trace('CONTROLLER', `ProductsController.detail(): product ${id}`);
    const product = await this.products.findOne(id);
    if (!product) throw new NotFoundException();

    const reviews = await this.reviews.forProduct(id);
    res.render('product', {
      title: product.name,
      product,
      reviews,
      outOfStock: product.stock < 1,
      lowStock: product.stock > 0 && product.stock <= 5,
    });
  }
}
