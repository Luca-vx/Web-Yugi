import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { Icon } from '../../../components/Icon';
import { ApiError } from '../../../lib/api/client';
import { adminApi } from '../../../lib/api/endpoints';
import type { UserDto } from '../../../types/api';

export function AdminUsersPage() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserDto[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);
  const [selected, setSelected] = useState<UserDto | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const pageCount = Math.max(1, Math.ceil(users.length / pageSize));
  const visibleUsers = users.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      setBlocked(false);
      adminApi
        .listUsers(search)
        .then((result) => {
          if (active) setUsers(result);
        })
        .catch((reason) => {
          if (!active) return;
          if (reason instanceof ApiError && reason.status === 401)
            navigate('/login', { replace: true });
          else if (reason instanceof ApiError && reason.status === 403) {
            setUsers([]);
            setSelected(null);
            setBlocked(true);
          } else
            setError(
              reason instanceof Error ? reason.message : 'Não foi possível carregar os usuários.',
            );
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, navigate]);

  useEffect(() => {
    setPage(1);
  }, [search]);
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  async function openUser(id: number) {
    setError('');
    setFeedback('');
    try {
      const user = await adminApi.getUser(id);
      setSelected(user);
      setName(user.name);
      setEmail(user.email);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        navigate('/login', { replace: true });
      else if (reason instanceof ApiError && reason.status === 403) {
        setUsers([]);
        setSelected(null);
        setBlocked(true);
      } else
        setError(
          reason instanceof Error ? reason.message : 'Não foi possível consultar essa conta.',
        );
    }
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      const updated = await adminApi.updateUser(selected.id, { name, email });
      setSelected(updated);
      setUsers((current) =>
        current
          .filter(
            (user) =>
              user.id !== updated.id ||
              !search.trim() ||
              `${updated.name} ${updated.email}`
                .toLocaleLowerCase()
                .includes(search.trim().toLocaleLowerCase()),
          )
          .map((user) => (user.id === updated.id ? updated : user)),
      );
      setName(updated.name);
      setEmail(updated.email);
      setFeedback('Os dados do usuário foram atualizados.');
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401)
        navigate('/login', { replace: true });
      else if (reason instanceof ApiError && reason.status === 403) {
        setUsers([]);
        setSelected(null);
        setBlocked(true);
      } else
        setError(
          reason instanceof Error ? reason.message : 'Não foi possível salvar as alterações.',
        );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="admin-page-content">
      <div className="admin-page-title">
        <div>
          <span className="eyebrow">CONTAS CADASTRADAS</span>
          <h2>Usuários</h2>
          <p className="muted">Pesquise contas e atualize os dados de contato permitidos.</p>
        </div>
        <span className="admin-count">
          {loading ? '…' : users.length} {users.length === 1 ? 'usuário' : 'usuários'}
        </span>
      </div>
      {blocked ? (
        <div className="admin-alert" role="alert">
          <strong>Acesso administrativo revogado.</strong>
          <span>Atualize a página após verificar sua conta ou retorne à área principal.</span>
          <Link className="button button-secondary" to="/dashboard">
            Voltar à aplicação
          </Link>
        </div>
      ) : (
        <>
          <div className="panel admin-toolbar">
            <label className="admin-search">
              <span>Pesquisar por nome ou e-mail</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Ex.: Lucas ou lucas@email.com"
              />
            </label>
            <span className="admin-toolbar-hint">A API não expõe senhas nem hashes.</span>
          </div>
          {error && (
            <p className="admin-error" role="alert">
              {error}
            </p>
          )}
          <div className="panel admin-table-panel" aria-busy={loading}>
            {loading ? (
              <p className="admin-empty" role="status">
                Carregando usuários…
              </p>
            ) : users.length === 0 ? (
              <p className="admin-empty">
                {search
                  ? 'Nenhum usuário corresponde à pesquisa.'
                  : 'Ainda não há usuários cadastrados.'}
              </p>
            ) : (
              <div className="admin-table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th scope="col">Usuário</th>
                      <th scope="col">E-mail</th>
                      <th scope="col">Cadastro</th>
                      <th scope="col">Acesso</th>
                      <th scope="col">
                        <span className="sr-only">Ações</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleUsers.map((user) => (
                      <tr key={user.id}>
                        <td data-label="Usuário">
                          <span className="admin-user-name">{user.name}</span>
                          <small>ID {user.id}</small>
                        </td>
                        <td data-label="E-mail">{user.email}</td>
                        <td data-label="Cadastro">
                          {user.dataCadastro
                            ? new Date(user.dataCadastro).toLocaleDateString('pt-BR')
                            : '—'}
                        </td>
                        <td data-label="Acesso">
                          <span className={`admin-status-pill ${user.isAdmin ? 'is-admin' : ''}`}>
                            {user.isAdmin ? 'Administrador' : 'Usuário'}
                          </span>
                          {user.mustChangePassword && (
                            <small className="admin-substatus">Troca de senha pendente</small>
                          )}
                        </td>
                        <td data-label="Ação">
                          <button
                            type="button"
                            className="button button-secondary admin-small-button admin-icon-button"
                            onClick={() => void openUser(user.id)}
                          >
                            <Icon name="edit" size={15} />
                            Ver e editar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {!loading && users.length > pageSize && (
            <nav className="admin-pagination" aria-label="Paginação de usuários">
              <button
                type="button"
                className="button button-secondary"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                Anterior
              </button>
              <span>
                Página {page} de {pageCount} · {users.length} usuários
              </span>
              <button
                type="button"
                className="button button-secondary"
                disabled={page >= pageCount}
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              >
                Próxima
              </button>
            </nav>
          )}
          {selected && (
            <form className="panel admin-edit-panel" onSubmit={save}>
              <div className="admin-edit-heading">
                <div>
                  <span className="eyebrow">CONTA #{selected.id}</span>
                  <h3>Dados do usuário</h3>
                </div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => setSelected(null)}
                >
                  Fechar
                </button>
              </div>
              <div className="admin-form-grid">
                <label>
                  Nome
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    required
                    minLength={3}
                    maxLength={100}
                  />
                </label>
                <label>
                  E-mail
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    maxLength={254}
                  />
                </label>
                <label>
                  Data de cadastro
                  <input
                    value={
                      selected.dataCadastro
                        ? new Date(selected.dataCadastro).toLocaleString('pt-BR')
                        : '—'
                    }
                    readOnly
                  />
                </label>
                <label>
                  Privilégio
                  <input value={selected.isAdmin ? 'Administrador' : 'Usuário comum'} readOnly />
                </label>
              </div>
              <p className="admin-toolbar-hint">
                Privilégios administrativos e estado da conta não podem ser alterados por esta API.
              </p>
              {feedback && (
                <p className="admin-success" role="status">
                  {feedback}
                </p>
              )}
              {error && (
                <p className="admin-error" role="alert">
                  {error}
                </p>
              )}
              <button type="submit" className="button button-primary" disabled={saving}>
                {saving ? 'Salvando…' : 'Salvar alterações'}
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
