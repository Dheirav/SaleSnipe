export interface StorePrice {
  store: string; listing: string; price: number; mrp: number | null; inStock: boolean; stale: boolean;
  title: string; url: string; checkedAt: string;
}
export interface Product {
  id: string; title: string; brand: string; image: string;
  lowestPrice: number | null; lowestStore: string | null; saving: number; suspect: boolean;
  stores: StorePrice[];
}
export interface Listing { store: string; listing: string; points: { price: number; at: string }[] }
export interface Browse {
  items: Product[]; total: number; page: number; pages: number; brands: string[]; lastChecked: string | null;
}
export interface Mine {
  watchlist: string[];
  alerts: { productId: string; targetPrice: number; notifiedAt: string | null }[];
  products: Product[];
}
export interface User { id: string; name: string; email: string }

export const token = {
  get: () => localStorage.getItem('token'),
  set: (t: string) => localStorage.setItem('token', t),
  clear: () => localStorage.removeItem('token'),
};

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token.get() && { Authorization: `Bearer ${token.get()}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error('Cannot reach the server. Check that it is running.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data as T;
}
