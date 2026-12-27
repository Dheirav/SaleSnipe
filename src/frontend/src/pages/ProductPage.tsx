import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, Listing, Mine, Product } from '../api';
import { useAuth } from '../auth';
import { rupees, storeName, when } from '../format';
import { Problem, ProductImage } from '../ui';

export default function ProductPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [product, setProduct] = useState<Product | null>(null);
  const [history, setHistory] = useState<Listing[]>([]);
  const [mine, setMine] = useState<Mine | null>(null);
  const [target, setTarget] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError('');
    api<{ product: Product; history: Listing[] }>(`/products/${id}`)
      .then((r) => { setProduct(r.product); setHistory(r.history); })
      .catch((e) => setError(e.message));
  }, [id]);
  useEffect(load, [load]);
  useEffect(() => {
    if (user) api<Mine>('/me').then(setMine).catch((e) => toast.error(e.message));
    else setMine(null);
  }, [user]);

  const alert = mine?.alerts.find((a) => a.productId === id);
  useEffect(() => {
    if (alert) setTarget(String(alert.targetPrice));
    else if (product?.lowestPrice) setTarget(String(Math.floor(product.lowestPrice * 0.9)));
  }, [alert, product]);

  const change = async (path: string, method: string, done: string, body?: object) => {
    if (!user) { navigate(`/login?next=${encodeURIComponent(pathname)}`); return; }
    setBusy(true);
    try {
      setMine(await api<Mine>(path, method, body));
      toast.success(done);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (error) return <Problem message={error} retry={load} />;
  if (!product) return <div className="h-64 animate-pulse rounded-xl bg-slate-200 motion-reduce:animate-none" aria-label="Loading product" />;

  const watched = mine?.watchlist.includes(product.id);
  // Only the listings compared above. Mixing in other colours would read as
  // price moves that never happened.
  const changes = history
    .filter((l) => product.stores.some((s) => s.store === l.store && s.listing === l.listing))
    .flatMap((l) => l.points.map((p, i) => ({ ...p, store: l.store, was: i ? l.points[i - 1].price : null })))
    .filter((c) => c.was !== c.price)
    .sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <Link to="/" onClick={(e) => { if (window.history.length > 1) { e.preventDefault(); navigate(-1); } }}
        className="inline-flex min-h-[44px] items-center text-sm font-medium text-primary-700 hover:underline">
        Back to all earbuds
      </Link>

      <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
        <ProductImage src={product.image} className="panel h-48 w-full shrink-0 p-4 sm:w-48" />
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{product.title}</h1>
          {product.lowestPrice
            ? <p className="mt-2"><span className="text-3xl font-bold">{rupees(product.lowestPrice)}</span> <span className="text-slate-600">at {storeName(product.lowestStore!)}</span></p>
            : <p className="mt-2 text-slate-600">No current price. Every listing is out of stock or has not been checked recently.</p>}
          {product.saving > 0 && <p className="font-semibold text-emerald-700">You save {rupees(product.saving)} compared with the other store.</p>}
          {product.suspect && <p className="mt-1 font-medium text-amber-800">These prices are far apart. Check that both listings are the same model.</p>}
          <button type="button" className="btn-quiet mt-3" disabled={busy}
            onClick={() => change(`/me/watchlist/${product.id}`, watched ? 'DELETE' : 'PUT', watched ? 'Removed from watchlist' : 'Added to watchlist')}>
            {watched ? 'Remove from watchlist' : 'Add to watchlist'}
          </button>
        </div>
      </div>

      <h2 className="mt-8 text-lg font-semibold">Compare stores</h2>
      <ul className="panel mt-3 divide-y divide-slate-100">
        {product.stores.map((s) => (
          <li key={s.store} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{storeName(s.store)}</p>
              <p className="line-clamp-2 text-sm text-slate-600">{s.title}</p>
              <p className="text-xs text-slate-600">Checked {when(s.checkedAt)}{s.stale && ', may be out of date'}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xl font-bold">{rupees(s.price)}</p>
              <p className="text-sm text-slate-600">{!s.inStock ? 'Out of stock' : s.mrp ? <>MRP <s>{rupees(s.mrp)}</s></> : 'In stock'}</p>
            </div>
            <a href={s.url} target="_blank" rel="noopener noreferrer" className={s.store === product.lowestStore ? 'btn-primary' : 'btn-quiet'}>
              Open on {storeName(s.store)}
            </a>
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-lg font-semibold">Email me when it gets cheaper</h2>
      <form className="panel mt-3 flex flex-wrap items-end gap-3 p-4"
        onSubmit={(e) => { e.preventDefault(); change(`/me/alerts/${product.id}`, 'PUT', 'Alert saved', { targetPrice: Number(target) }); }}>
        <label className="text-sm font-medium text-slate-700">
          Target price in rupees
          <input type="number" name="target" autoComplete="off" inputMode="numeric" min="1" max="10000000" step="1" required className="field mt-1 !w-44"
            value={target} onChange={(e) => setTarget(e.target.value)} />
        </label>
        <button type="submit" className="btn-primary" disabled={busy}>{alert ? 'Update alert' : 'Create alert'}</button>
        {alert && <button type="button" className="btn-quiet" disabled={busy} onClick={() => window.confirm('Delete this price alert?') && change(`/me/alerts/${product.id}`, 'DELETE', 'Alert deleted')}>Delete alert</button>}
        {alert?.notifiedAt && <p className="w-full text-sm text-slate-600">Email sent {when(alert.notifiedAt)}.</p>}
        {!user && <p className="w-full text-sm text-slate-600">You will be asked to log in first.</p>}
      </form>

      <h2 className="mt-8 text-lg font-semibold">Price history</h2>
      <ul className="panel mt-3 divide-y divide-slate-100 text-sm">
        {changes.map((c) => (
          <li key={`${c.store}-${c.at}`} className="flex justify-between gap-3 px-4 py-3">
            <span className="text-slate-600">{when(c.at)}, {storeName(c.store)}, {c.was === null ? 'first seen' : `was ${rupees(c.was)}`}</span>
            <span className="font-medium">{rupees(c.price)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
