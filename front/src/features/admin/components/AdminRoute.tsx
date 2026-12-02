import { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';

import { ApiError } from '../../../lib/api/client';
import { authApi } from '../../../lib/api/endpoints';
import type { UserDto } from '../../../types/api';

export function AdminRoute() {
  const location = useLocation();
  const [user, setUser] = useState<UserDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    authApi
      .me()
      .then((current) => {
        if (active) setUser(current);
      })
      .catch((reason) => {
        if (!active) return;
        if (reason instanceof ApiError && reason.status === 401)
          setError('Sua sessão expirou. Entre novamente para continuar.');
        else
          setError(
            reason instanceof Error ? reason.message : 'Não foi possível verificar seu acesso.',
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry, location.pathname]);

  if (loading)
    return (
      <main className="dashboard-loading" role="status" aria-live="polite">
        <p>Verificando acesso administrativo…</p>
      </main>
    );
  if (error)
    return (
      <main className="dashboard-loading">
        <p role="alert">{error}</p>
        {error.includes('sessão expirou') ? (
          <Navigate to="/login" replace state={{ from: location }} />
        ) : (
          <button
            type="button"
            className="button button-secondary"
            onClick={() => setRetry((value) => value + 1)}
          >
            Tentar novamente
          </button>
        )}
      </main>
    );
  if (!user?.isAdmin)
    return (
      <main className="dashboard-loading">
        <h1>Acesso administrativo não habilitado</h1>
        <p role="alert">
          A conta autenticada não está marcada como administradora. Trocar a senha não altera as
          permissões da conta; peça a um administrador do sistema para conferir o papel cadastrado.
        </p>
        <Link className="button button-secondary" to="/dashboard">
          Voltar à área principal
        </Link>
      </main>
    );
  return <Outlet context={user} />;
}
