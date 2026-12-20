import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { addCartItem, fetchCategories, fetchProducts, getApiError } from './api.js';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function ProductCard({ product, isAdding, onAddToCart }) {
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
            <button
              type="button"
              className="btn btn-small btn-primary"
              onClick={() => onAddToCart(product)}
              disabled={isAdding}
            >
              {isAdding ? 'Adding…' : 'Add to cart'}
            </button>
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
  const [products, setProducts] = useState(payload.products);
  const [categories, setCategories] = useState(payload.categories);
  const [isLoading, setIsLoading] = useState(false);
  const [productsError, setProductsError] = useState('');
  const [categoriesError, setCategoriesError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [addingProductId, setAddingProductId] = useState(null);
  const [cartFeedback, setCartFeedback] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchCategories(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) {
          setCategories(result);
          setCategoriesError('');
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) setCategoriesError(getApiError(error).message);
      });

    return () => controller.abort();
  }, [reloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setIsLoading(true);
      setProductsError('');

      try {
        const results = await fetchProducts(
          { q: query.trim() || undefined, category: category || undefined, sort },
          controller.signal,
        );
        setProducts(results);
      } catch (error) {
        if (!controller.signal.aborted) setProductsError(getApiError(error).message);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [query, category, sort, reloadKey]);

  const visibleProducts = products;

  const isFiltered = Boolean(query.trim() || category);
  const returnToParams = new URLSearchParams();
  if (query.trim()) returnToParams.set('q', query.trim());
  if (category) returnToParams.set('category', category);
  if (sort !== 'featured') returnToParams.set('sort', sort);
  const queryString = returnToParams.toString();
  const returnTo = `/${queryString ? `?${queryString}` : ''}#products`;

  useEffect(() => {
    window.history.replaceState(null, '', returnTo);
  }, [returnTo]);

  async function handleAddToCart(product) {
    setAddingProductId(product.id);
    setCartFeedback(null);

    try {
      const result = await addCartItem({ _csrf: csrfToken, productId: product.id, quantity: 1 });
      setCartFeedback({ message: result.message, needsLogin: false });
      document.dispatchEvent(
        new CustomEvent('nook:cart-updated', { detail: { itemCount: result.cart.itemCount } }),
      );
    } catch (error) {
      const apiError = getApiError(error);
      setCartFeedback({ message: apiError.message, needsLogin: apiError.status === 401 });
    } finally {
      setAddingProductId(null);
    }
  }

  return (
    <section className="container listing" id="products">
      <div className="section-head">
        <h2>{isFiltered ? 'Search results' : 'All products'}</h2>
        <p className="muted">
          {visibleProducts.length} {visibleProducts.length === 1 ? 'product' : 'products'}
        </p>
      </div>
      {(productsError || categoriesError) && (
        <p className="catalog-feedback flash flash-error" role="alert">
          {productsError} {categoriesError}{' '}
          <button type="button" className="catalog-clear" onClick={() => setReloadKey((key) => key + 1)}>
            Retry
          </button>
        </p>
      )}
      {cartFeedback && (
        <p
          className={`catalog-feedback flash ${cartFeedback.needsLogin ? 'flash-error' : 'flash-success'}`}
          role={cartFeedback.needsLogin ? 'alert' : 'status'}
        >
          {cartFeedback.message}{' '}
          {cartFeedback.needsLogin && <a href="/login">Log in</a>}
        </p>
      )}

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

      {isLoading && (
        <p className="muted" role="status">
          Updating products…
        </p>
      )}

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
        {categories.map((name) => (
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
            <ProductCard
              key={product.id}
              product={product}
              isAdding={addingProductId !== null}
              onAddToCart={handleAddToCart}
            />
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
