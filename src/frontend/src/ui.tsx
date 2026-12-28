import React, { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { useAuth } from './auth';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  React.useEffect(() => setOpen(false), [pathname]);

  const link = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium ${isActive ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-100'}`;

  const links = (
    <>
      <NavLink to="/" end className={link}>Browse</NavLink>
      <NavLink to="/watchlist" className={link}>Watchlist</NavLink>
      {user ? (
        <button type="button" onClick={signOut} className="flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-100">
          Log out
        </button>
      ) : (
        <NavLink to="/login" className={link}>Log in</NavLink>
      )}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:rounded-lg focus:bg-white focus:p-3">Skip to content</a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2">
          <Link to="/" translate="no" className="flex min-h-[44px] items-center text-xl font-bold text-primary-700">SaleSnipe</Link>
          <nav className="hidden gap-1 sm:flex" aria-label="Main">{links}</nav>
          <button type="button" className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 sm:hidden"
            aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            {open ? <XMarkIcon className="h-6 w-6" aria-hidden="true" /> : <Bars3Icon className="h-6 w-6" aria-hidden="true" />}
          </button>
        </div>
        {open && <nav className="menu flex flex-col gap-1 border-t border-slate-100 px-4 py-2 sm:hidden" aria-label="Main">{links}</nav>}
      </header>
      <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">{children}</main>
      <footer className="mx-auto w-full max-w-6xl px-4 py-6 text-sm text-slate-600">
        Prices come from the stores' public pages and may have changed. Check the store before you buy.
      </footer>
    </div>
  );
}

export function Problem({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div role="alert" className="panel flex flex-col items-start gap-3 p-6">
      <p className="text-slate-700">{message}</p>
      {retry && <button type="button" className="btn-quiet" onClick={retry}>Try again</button>}
    </div>
  );
}

export function ProductImage({ src, className }: { src: string; className: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`flex items-center justify-center overflow-hidden rounded-lg bg-white ${className}`}>
      {src && !failed
        // The name is always printed beside the image, so the image is decorative.
        ? <img src={src} alt="" width={160} height={160} loading="lazy" onError={() => setFailed(true)} className="max-h-full max-w-full object-contain" />
        : <span className="text-xs text-slate-500">No image</span>}
    </div>
  );
}
