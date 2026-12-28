import React, { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth';

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, signIn } = useAuth();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Only paths inside this app, so a crafted link cannot send people elsewhere.
  const asked = params.get('next') || '';
  const next = /^\/(?!\/)/.test(asked) ? asked : '/';
  if (user) return <Navigate to={next} replace />;

  const creating = mode === 'register';
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signIn(mode, form);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  const field = (key: keyof typeof form, label: string, type: string, autoComplete: string) => (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input type={type} name={key} spellCheck={false} required autoComplete={autoComplete} minLength={type === 'password' && creating ? 8 : undefined}
        maxLength={{ name: 80, email: 254, password: 72 }[key]}
        className="field mt-1" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );

  return (
    <div className="panel mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-bold">{creating ? 'Create an account' : 'Log in'}</h1>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
        {creating && field('name', 'Name', 'text', 'name')}
        {field('email', 'Email', 'email', 'email')}
        {field('password', creating ? 'Password (at least 8 characters)' : 'Password', 'password', creating ? 'new-password' : 'current-password')}
        {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Please wait…' : creating ? 'Create account' : 'Log in'}</button>
      </form>
      <p className="mt-4 text-sm text-slate-600">
        {creating ? 'Already have an account?' : 'New here?'}{' '}
        <Link className="font-semibold text-primary-700 hover:underline" to={`/${creating ? 'login' : 'register'}${asked ? `?next=${encodeURIComponent(next)}` : ''}`}>
          {creating ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </div>
  );
}
