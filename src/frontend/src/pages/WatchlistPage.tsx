import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, Mine } from '../api';
import { rupees, storeName } from '../format';
import { Problem, ProductImage } from '../ui';

export default function WatchlistPage() {
  const [mine, setMine] = useState<Mine | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api<Mine>('/me').then(setMine).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  const remove = async (id: string) => {
    try {
      // Removing a row clears both the watch and its alert.
      await api<Mine>(`/me/alerts/${id}`, 'DELETE');
      setMine(await api<Mine>(`/me/watchlist/${id}`, 'DELETE'));
      toast.success('Removed');
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-bold sm:text-3xl">Watchlist</h1>
      <div className="mt-6">
        {error ? <Problem message={error} retry={load} />
          : !mine ? <div className="h-32 animate-pulse rounded-xl bg-slate-200 motion-reduce:animate-none" aria-label="Loading watchlist" />
            : mine.products.length === 0 ? (
              <div className="panel p-6">
                <p className="text-slate-700">Nothing here yet. Add earbuds to the watchlist or create a price alert to see them here.</p>
                <Link to="/" className="btn-primary mt-3">Browse earbuds</Link>
              </div>
            ) : (
              <ul className="panel divide-y divide-slate-100">
                {mine.products.map((p) => {
                  const alert = mine.alerts.find((a) => a.productId === p.id);
                  return (
                    <li key={p.id} className="flex flex-wrap items-center gap-4 p-4">
                      <ProductImage src={p.image} className="h-16 w-16 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <Link to={`/product/${p.id}`} className="block py-1 font-semibold hover:underline">{p.title}</Link>
                        <p className="text-sm text-slate-600">
                          {p.lowestPrice ? `${rupees(p.lowestPrice)} at ${storeName(p.lowestStore!)}` : 'No current price'}
                        </p>
                        {alert && <p className="text-sm text-slate-600">Alert at {rupees(alert.targetPrice)}</p>}
                      </div>
                      <button type="button" className="btn-quiet" onClick={() => window.confirm(`Remove ${p.title} and its price alert?`) && remove(p.id)}>Remove</button>
                    </li>
                  );
                })}
              </ul>
            )}
      </div>
    </>
  );
}
