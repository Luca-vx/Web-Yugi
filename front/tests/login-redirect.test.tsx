import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LoginPage } from '../src/features/auth/pages/LoginPage';
import { ApiError } from '../src/lib/api/client';
import { authApi } from '../src/lib/api/endpoints';
import type { UserDto } from '../src/types/api';

vi.mock('../src/lib/api/endpoints', () => ({ authApi: { me: vi.fn(), login: vi.fn() } }));

const admin: UserDto = {
  id: 1,
  name: 'Admin',
  email: 'admin@example.com',
  dataCadastro: '2026-01-01',
  isAdmin: true,
  mustChangePassword: false,
};
const regular: UserDto = { ...admin, id: 2, name: 'Duelista', isAdmin: false };

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<p>Painel administrativo</p>} />
        <Route path="/dashboard" element={<p>Painel do duelista</p>} />
        <Route path="/conta" element={<p>Troca de senha</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('destination after authentication', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it('sends a newly authenticated administrator to the admin panel', async () => {
    vi.mocked(authApi.me).mockRejectedValue(new ApiError('Unauthorized', 401));
    vi.mocked(authApi.login).mockResolvedValue(admin);
    renderLogin();
    fireEvent.change(screen.getByLabelText('E-mail ou nome de usuário'), {
      target: { value: 'admin@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'strong-password' } });
    fireEvent.submit(screen.getByLabelText('E-mail ou nome de usuário').closest('form')!);
    expect(await screen.findByText('Painel administrativo')).toBeInTheDocument();
  });

  it('sends an ordinary user to the regular dashboard', async () => {
    vi.mocked(authApi.me).mockRejectedValue(new ApiError('Unauthorized', 401));
    vi.mocked(authApi.login).mockResolvedValue(regular);
    renderLogin();
    fireEvent.change(screen.getByLabelText('E-mail ou nome de usuário'), {
      target: { value: regular.email },
    });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'strong-password' } });
    fireEvent.submit(screen.getByLabelText('E-mail ou nome de usuário').closest('form')!);
    expect(await screen.findByText('Painel do duelista')).toBeInTheDocument();
  });

  it('sends an administrator who must change the initial password to the account page', async () => {
    vi.mocked(authApi.me).mockRejectedValue(new ApiError('Unauthorized', 401));
    vi.mocked(authApi.login).mockResolvedValue({ ...admin, mustChangePassword: true });
    renderLogin();
    fireEvent.change(screen.getByLabelText('E-mail ou nome de usuário'), {
      target: { value: admin.email },
    });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'admin' } });
    fireEvent.submit(screen.getByLabelText('E-mail ou nome de usuário').closest('form')!);
    expect(await screen.findByText('Troca de senha')).toBeInTheDocument();
  });

  it('routes an already-authenticated administrator to the admin panel', async () => {
    vi.mocked(authApi.me).mockResolvedValue(admin);
    renderLogin();
    await waitFor(() => expect(screen.getByText('Painel administrativo')).toBeInTheDocument());
  });
});
