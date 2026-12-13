import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function ProductCard({ product, csrfToken, returnTo }) {
  const rating = Math.max(0, Math.min(5, Math.round(product.avgRating || 0)));

  return (
    <article className="product-card">
      <a
        className="tile"
        href={`/products/${product.id}`}
        style={{ background: product.color }}
        aria-hidden="true"
        tabIndex="-1"
      >
        <span className="tile-emoji">{product.emoji}</span>
        {product.stock < 1 && <span className="badge badge-out">Sold out</span>}
      </a>
      <div className="card-body">
        <h3 className="card-title">
          <a href={`/products/${product.id}`}>{product.name}</a>
        </h3>
        <p className="card-meta">
          {product.reviewCount > 0 ? (
            <>
              <span className="stars" role="img" aria-label={`${rating} out of 5 stars`}>
                {'★'.repeat(rating)}
                <span className="stars-off">{'★'.repeat(5 - rating)}</span>
              </span>
              <span className="muted">
                {Number(product.avgRating).toFixed(1)} ({product.reviewCount})
              </span>
            </>
          ) : (
            <span className="muted">No reviews yet</span>
          )}
        </p>
        <div className="card-foot">
          <p className="price">{currency.format(product.priceCents / 100)}</p>
          {product.stock > 0 ? (
            <form method="post" action="/cart/add">
              <input type="hidden" name="_csrf" value={csrfToken} />
              <input type="hidden" name="productId" value={product.id} />
              <input type="hidden" name="quantity" value="1" />
              <input type="hidden" name="returnTo" value={returnTo} />
              <button type="submit" className="btn btn-small btn-primary">
                Add to cart
              </button>
            </form>
          ) : (
            <a className="btn btn-small btn-quiet" href={`/products/${product.id}`}>
              View
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

function ProductCatalog({ payload, csrfToken }) {
  const [query, setQuery] = useState(payload.filters.q);
  const [category, setCategory] = useState(payload.filters.category);
  const [sort, setSort] = useState(payload.filters.sort);

  const visibleProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const matches = payload.products.filter((product) => {
      const matchesQuery =
        !normalizedQuery ||
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.description.toLowerCase().includes(normalizedQuery);
      return matchesQuery && (!category || product.category === category);
    });

    switch (sort) {
      case 'price-asc':
        return matches.sort((a, b) => a.priceCents - b.priceCents);
      case 'price-desc':
        return matches.sort((a, b) => b.priceCents - a.priceCents);
      case 'name':
        return matches.sort((a, b) => a.name.localeCompare(b.name));
      default:
        return matches;
    }
  }, [payload.products, query, category, sort]);

  const isFiltered = Boolean(query || category);
  const returnToParams = new URLSearchParams();
  if (query.trim()) returnToParams.set('q', query.trim());
  if (category) returnToParams.set('category', category);
  if (sort !== 'featured') returnToParams.set('sort', sort);
  const queryString = returnToParams.toString();
  const returnTo = `/${queryString ? `?${queryString}` : ''}#products`;

  useEffect(() => {
    window.history.replaceState(null, '', returnTo);
  }, [returnTo]);

  return (
    <section className="container listing" id="products">
      <div className="section-head">
        <h2>{isFiltered ? 'Search results' : 'All products'}</h2>
        <p className="muted">
          {visibleProducts.length} {visibleProducts.length === 1 ? 'product' : 'products'}
        </p>
      </div>

      <form className="filters" role="search" onSubmit={(event) => event.preventDefault()}>
        <label className="visually-hidden" htmlFor="catalog-search">
          Search products
        </label>
        <input
          id="catalog-search"
          className="input"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search products"
        />
        <label className="visually-hidden" htmlFor="catalog-sort">
          Sort by
        </label>
        <select
          id="catalog-sort"
          className="input"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
        >
          <option value="featured">Featured</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="name">Name</option>
        </select>
      </form>

      <ul className="chips" aria-label="Categories">
        <li>
          <button
            type="button"
            className={`chip${category ? '' : ' chip-active'}`}
            aria-current={category ? undefined : 'true'}
            onClick={() => setCategory('')}
          >
            All
          </button>
        </li>
        {payload.categories.map((name) => (
          <li key={name}>
            <button
              type="button"
              className={`chip${category === name ? ' chip-active' : ''}`}
              aria-current={category === name ? 'true' : undefined}
              onClick={() => setCategory(name)}
            >
              {name}
            </button>
          </li>
        ))}
      </ul>

      {visibleProducts.length > 0 ? (
        <div className="product-grid">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} csrfToken={csrfToken} returnTo={returnTo} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <h3>No products match your search</h3>
          <p>
            Try a different word, or{' '}
            <button
              type="button"
              className="catalog-clear"
              onClick={() => {
                setQuery('');
                setCategory('');
              }}
            >
              clear the filters
            </button>
            .
          </p>
        </div>
      )}
    </section>
  );
}

const rootElement = document.getElementById('product-catalog');
const fallbackElement = document.getElementById('catalog-fallback');

if (rootElement && fallbackElement) {
  const payload = JSON.parse(rootElement.dataset.payload);
  flushSync(() => {
    createRoot(rootElement).render(
      <ProductCatalog payload={payload} csrfToken={rootElement.dataset.csrfToken} />,
    );
  });
  rootElement.hidden = false;
  fallbackElement.hidden = true;
}
