import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { ApiError } from '../../../lib/api/client';
import { authApi } from '../../../lib/api/endpoints';
import type { UserDto } from '../../../types/api';
import { AppShell } from '../components/AppShell';

export function AccountPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserDto | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error'>('success');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  useEffect(() => {
    let active = true;
    setLoadError('');
    setLoading(true);
    authApi
      .me()
      .then((current) => {
        if (active) {
          setUser(current);
          setName(current.name);
          setEmail(current.email);
        }
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401)
          navigate('/login', { replace: true });
        else
          setLoadError(
            error instanceof Error ? error.message : 'Não foi possível carregar sua conta.',
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [navigate, reloadCount]);
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await authApi.updateMe({
        Name: name,
        Email: email,
        ...(password ? { Senha: password, SenhaAtual: currentPassword } : {}),
      });
      const updated = await authApi.me();
      setUser(updated);
      setName(updated.name);
      setEmail(updated.email);
      setPassword('');
      setCurrentPassword('');
      setMessageType('success');
      setMessage('Suas informações foram atualizadas.');
    } catch (reason) {
      setMessageType('error');
      setMessage(
        reason instanceof Error ? reason.message : 'Não foi possível salvar suas alterações.',
      );
    } finally {
      setBusy(false);
    }
  }
  if (loading)
    return (
      <main className="dashboard-loading" role="status" aria-live="polite">
        <p>Carregando sua conta…</p>
      </main>
    );
  if (!user)
    return (
      <main className="dashboard-loading">
        <p role="alert">{loadError || 'Não foi possível carregar sua conta.'}</p>
        <button
          className="button button-primary"
          onClick={() => setReloadCount((value) => value + 1)}
        >
          Tentar novamente
        </button>
        <Link to="/login">Ir para o login</Link>
      </main>
    );
  return (
    <AppShell title="Minha conta" userName={user.name} isAdmin={user.isAdmin}>
      <section className="catalog-page-heading">
        <div>
          <span className="eyebrow">PERFIL DO DUELISTA</span>
          <h1>Minha conta</h1>
          <p className="muted">Consulte e atualize suas informações pessoais.</p>
        </div>
      </section>
      <form className="panel account-edit-panel" onSubmit={save}>
        <div className="account-profile-summary">
          <span className="avatar account-avatar">{user.name.trim().charAt(0).toUpperCase()}</span>
          <div>
            <strong>{user.name}</strong>
            <span className={`account-role-label ${user.isAdmin ? 'is-admin' : ''}`}>
              {user.isAdmin ? 'Administrador' : 'Conta de usuário'}
            </span>
            <span>
              Conta criada em{' '}
              {user.dataCadastro ? new Date(user.dataCadastro).toLocaleDateString('pt-BR') : '—'}
            </span>
          </div>
        </div>
        <label>
          Nome de usuário
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
        </label>
        <label>
          E-mail
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            maxLength={254}
          />
        </label>
        <label>
          Senha atual <small>(necessária para trocar a senha)</small>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Preencha apenas ao trocar a senha"
          />
        </label>
        <label>
          Nova senha <small>(opcional)</small>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
            placeholder="Mínimo de 8 caracteres"
          />
        </label>
        {message && (
          <p
            className={messageType === 'success' ? 'account-save-message' : 'dashboard-error'}
            role={messageType === 'success' ? 'status' : 'alert'}
          >
            {message}
          </p>
        )}
        <button type="submit" className="button button-primary" disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar alterações'}
        </button>
      </form>
    </AppShell>
  );
}
