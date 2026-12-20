import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { Accept: 'application/json' },
});

function unwrap(response) {
  if (!response.data?.success) {
    throw new Error(response.data?.error?.message || 'The server returned an unexpected response.');
  }
  return response.data.data;
}

export async function fetchProducts(params, signal) {
  return unwrap(await api.get('/products', { params, signal }));
}

export async function fetchCategories(signal) {
  return unwrap(await api.get('/categories', { signal }));
}

export async function addCartItem(item) {
  return unwrap(await api.post('/cart/items', item));
}

export function getApiError(error) {
  if (axios.isAxiosError(error)) {
    return {
      message: error.response?.data?.error?.message || 'Could not connect to the store. Please try again.',
      status: error.response?.status,
    };
  }
  return {
    message: error instanceof Error ? error.message : 'Something went wrong. Please try again.',
    status: undefined,
  };
}
