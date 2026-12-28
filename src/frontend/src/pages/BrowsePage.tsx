import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, Browse, Product } from '../api';
import { brandName, rupees, storeName, when } from '../format';
import { Problem, ProductImage } from '../ui';

function Card({ product }: { product: Product }) {
  return (
    <Link to={`/product/${product.id}`} className="panel flex h-full gap-4 p-4 transition-shadow hover:shadow-md sm:flex-col">
      <ProductImage src={product.image} className="h-24 w-24 shrink-0 sm:h-40 sm:w-full" />
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="line-clamp-2 font-semibold leading-snug">{product.title}</h2>
        <p className="mt-2 text-2xl font-bold">
          {product.lowestPrice ? rupees(product.lowestPrice) : <span className="text-base font-medium text-slate-600">Out of stock</span>}
        </p>
        {product.saving > 0 && (
          <p className="text-sm font-semibold text-emerald-700">{rupees(product.saving)} less at {storeName(product.lowestStore!)}</p>
        )}
        {product.suspect && <p className="text-sm font-medium text-amber-800">Prices differ widely. Compare the listings.</p>}
        <dl className="mt-auto pt-3 text-sm">
          {product.stores.map((s) => (
            <div key={s.store} className="flex justify-between gap-2 border-t border-slate-100 py-1.5">
              <dt className="text-slate-600">{storeName(s.store)}</dt>
              <dd className="font-medium">{s.inStock ? rupees(s.price) : 'Out of stock'}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Link>
  );
}

export default function BrowsePage() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState<Browse | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState(params.get('q') || '');
  const query = params.toString();

  const load = useCallback(() => {
    let current = true;
    setLoading(true);
    setError('');
    api<Browse>(`/products?${query}`)
      .then((r) => current && setData(r))
      .catch((e) => current && setError(e.message))
      .finally(() => current && setLoading(false));
    return () => { current = false; };
  }, [query]);
  useEffect(load, [load]);
  useEffect(() => setText(params.get('q') || ''), [params]);

  // Filters live in the address, so Back returns to the same list.
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  return (
    <>
      <h1 className="text-2xl font-bold sm:text-3xl">Compare earbud prices</h1>
      <p className="mt-1 text-slate-600">
        Flipkart and Vijay Sales{data?.lastChecked && `, last checked ${when(data.lastChecked)}`}
      </p>

      <form role="search" className="mt-6 flex gap-2" onSubmit={(e) => { e.preventDefault(); set('q', text.trim()); }}>
        <input type="search" className="field" aria-label="Search by brand or model" placeholder="Brand or model…" name="q" autoComplete="off"
          value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn-primary">Search</button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <select className="field !w-auto" aria-label="Brand" value={params.get('brand') || ''} onChange={(e) => set('brand', e.target.value)}>
          <option value="">All brands</option>
          {data?.brands.map((b) => <option key={b} value={b}>{brandName(b)}</option>)}
        </select>
        <select className="field !w-auto" aria-label="Sort by" value={params.get('sort') || 'stores'} onChange={(e) => set('sort', e.target.value)}>
          <option value="stores">Compared first</option>
          <option value="saving">Biggest saving</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" className="h-5 w-5 accent-primary-600" checked={params.get('compared') === '1'}
            onChange={(e) => set('compared', e.target.checked ? '1' : '')} />
          On both stores only
        </label>
      </div>

      <div className="mt-6" aria-live="polite">
        {error ? <Problem message={error} retry={load} />
          : loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading products">
              {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="h-36 animate-pulse rounded-xl bg-slate-200 motion-reduce:animate-none sm:h-80" />)}
            </div>
          ) : data && data.total === 0 ? (
            <div className="panel p-6">
              {query
                ? <><p className="text-slate-700">No earbuds match these filters.</p><button type="button" className="btn-quiet mt-3" onClick={() => setParams({})}>Clear filters</button></>
                : <p className="text-slate-700">No prices yet. They appear here after the first fetch from the stores.</p>}
            </div>
          ) : data && (
            <>
              <p className="mb-3 text-sm text-slate-600">{data.total} {data.total === 1 ? 'product' : 'products'}</p>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {data.items.map((p) => <li key={p.id}><Card product={p} /></li>)}
              </ul>
              {data.pages > 1 && (
                <nav className="mt-6 flex items-center justify-center gap-3" aria-label="Pages">
                  <button type="button" className="btn-quiet" disabled={data.page <= 1} onClick={() => set('page', String(data.page - 1))}>Previous</button>
                  <span className="text-sm text-slate-600">Page {data.page} of {data.pages}</span>
                  <button type="button" className="btn-quiet" disabled={data.page >= data.pages} onClick={() => set('page', String(data.page + 1))}>Next</button>
                </nav>
              )}
            </>
          )}
      </div>
    </>
  );
}
