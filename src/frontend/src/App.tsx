import React from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './auth';
import { Layout } from './ui';
import AuthPage from './pages/AuthPage';
import BrowsePage from './pages/BrowsePage';
import ProductPage from './pages/ProductPage';
import WatchlistPage from './pages/WatchlistPage';

function Private({ children }: { children: React.ReactElement }) {
  const { user, ready } = useAuth();
  const { pathname } = useLocation();
  if (!ready) return null;
  return user ? children : <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="bottom-center" />
        <Layout>
          <Routes>
            <Route path="/" element={<BrowsePage />} />
            <Route path="/product/:id" element={<ProductPage />} />
            <Route path="/watchlist" element={<Private><WatchlistPage /></Private>} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="*" element={<><h1 className="text-2xl font-bold">Page not found</h1><Link to="/" className="btn-primary mt-4">Browse earbuds</Link></>} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
