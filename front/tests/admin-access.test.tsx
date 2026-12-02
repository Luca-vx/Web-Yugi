import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminRoute } from '../src/features/admin/components/AdminRoute';
import { AppShell } from '../src/features/dashboard/components/AppShell';
import { ApiError } from '../src/lib/api/client';
import { authApi } from '../src/lib/api/endpoints';
import type { UserDto } from '../src/types/api';

vi.mock('../src/lib/api/endpoints', () => ({ authApi: { me: vi.fn(), logout: vi.fn() } }));

const administrator: UserDto = {
  id: 1,
  name: 'Admin',
  email: 'admin@example.com',
  dataCadastro: '2026-01-01',
  isAdmin: true,
  mustChangePassword: false,
};
const member: UserDto = {
  ...administrator,
  id: 2,
  name: 'Duelista',
  email: 'duelista@example.com',
  isAdmin: false,
};

function GuardedRoutes() {
  return (
    <MemoryRouter initialEntries={['/admin/users']}>
      <Routes>
        <Route element={<AdminRoute />}>
          <Route path="/admin/:section" element={<p>Admin page</p>} />
        </Route>
        <Route path="/dashboard" element={<p>Regular dashboard</p>} />
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('admin route and navigation', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('allows an administrator after profile verification', async () => {
    vi.mocked(authApi.me).mockResolvedValue(administrator);
    render(<GuardedRoutes />);
    expect(await screen.findByText('Admin page')).toBeInTheDocument();
  });

  it.each(['users', 'cards'])(
    'explains that ordinary users need an admin role for /admin/%s',
    async (section) => {
      vi.mocked(authApi.me).mockResolvedValue(member);
      render(
        <MemoryRouter initialEntries={[`/admin/${section}`]}>
          <Routes>
            <Route element={<AdminRoute />}>
              <Route path="/admin/:section" element={<p>Admin page</p>} />
            </Route>
            <Route path="/dashboard" element={<p>Regular dashboard</p>} />
            <Route path="/login" element={<p>Login page</p>} />
          </Routes>
        </MemoryRouter>,
      );
      expect(
        await screen.findByRole('heading', { name: 'Acesso administrativo não habilitado' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Trocar a senha não altera as permissões da conta/),
      ).toBeInTheDocument();
      expect(screen.queryByText('Admin page')).not.toBeInTheDocument();
    },
  );

  it('sends visitors with an expired session to login', async () => {
    vi.mocked(authApi.me).mockRejectedValue(new ApiError('Unauthorized', 401));
    render(<GuardedRoutes />);
    expect(await screen.findByText('Login page')).toBeInTheDocument();
  });

  it('does not show the admin menu to ordinary users', () => {
    render(
      <MemoryRouter>
        <AppShell title="Início" userName={member.name} isAdmin={member.isAdmin}>
          <p>Content</p>
        </AppShell>
      </MemoryRouter>,
    );
    expect(screen.queryByRole('link', { name: 'Administração' })).not.toBeInTheDocument();
  });

  it('shows the admin menu to verified administrators', () => {
    render(
      <MemoryRouter>
        <AppShell title="Início" userName={administrator.name} isAdmin={administrator.isAdmin}>
          <p>Content</p>
        </AppShell>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Administração' })).toHaveAttribute('href', '/admin');
  });

  it('allows admins with a pending password flag to load admin pages', async () => {
    vi.mocked(authApi.me).mockResolvedValue({ ...administrator, mustChangePassword: true });
    render(
      <MemoryRouter initialEntries={['/admin/users']}>
        <Routes>
          <Route element={<AdminRoute />}>
            <Route path="/admin/users" element={<p>Admin page</p>} />
          </Route>
          <Route path="/conta" element={<p>Account page</p>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Admin page')).toBeInTheDocument();
  });
});
