import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { LOCALES } from '../config/locales';
import type { LocalKey } from '../types';

export function LoginScreen() {
  const { login, error, loading } = useApp();
  const [local, setLocal] = useState<LocalKey>('edison');
  const [code, setCode] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void login(local, code).catch(() => {});
  };

  return (
    <div className="mx-auto flex min-h-full max-w-sm flex-col justify-center p-6">
      <h1 className="mb-6 text-center text-2xl font-bold text-slate-900">Confirmá tus entregas</h1>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="local" className="mb-1 block text-sm font-medium text-slate-700">Local</label>
          <select
            id="local"
            value={local}
            onChange={(e) => setLocal(e.target.value as LocalKey)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3"
          >
            {LOCALES.map((l) => (
              <option key={l.key} value={l.key}>{l.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="code" className="mb-1 block text-sm font-medium text-slate-700">Código de acceso</label>
          <input
            id="code"
            type="password"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-3"
          />
        </div>
        {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={loading || !code}
          className="w-full rounded-lg bg-slate-900 py-3 font-semibold text-white disabled:opacity-50"
        >
          {loading ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </div>
  );
}
