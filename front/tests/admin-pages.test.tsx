import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AdminCardsPage } from '../src/features/admin/pages/AdminCardsPage';
import { AdminUsersPage } from '../src/features/admin/pages/AdminUsersPage';
import { ApiError } from '../src/lib/api/client';
import { adminApi, cardsApi } from '../src/lib/api/endpoints';
import type { CardDto, UserDto } from '../src/types/api';

vi.mock('../src/lib/api/endpoints', () => ({
  adminApi: { listUsers: vi.fn(), getUser: vi.fn(), updateUser: vi.fn() },
  cardsApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
}));

const user: UserDto = {
  id: 4,
  name: 'Duelista',
  email: 'duelista@example.com',
  dataCadastro: '2026-03-04T00:00:00Z',
  isAdmin: false,
  mustChangePassword: false,
};
const card: CardDto = {
  id: 21,
  name: 'Dragão Branco',
  type: 'Monster',
  description: 'Uma carta de teste',
  level: 8,
  attack: 3000,
  defense: 2500,
  imageUrl: null,
};
const renderPage = (page: ReactNode) => render(<MemoryRouter>{page}</MemoryRouter>);
class TestUrl extends URL {}
Object.defineProperties(TestUrl, {
  createObjectURL: { value: vi.fn(() => 'blob:preview') },
  revokeObjectURL: { value: vi.fn() },
});

describe('admin management pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(adminApi.listUsers).mockResolvedValue([user]);
    vi.mocked(adminApi.getUser).mockResolvedValue(user);
    vi.mocked(adminApi.updateUser).mockResolvedValue(user);
    vi.mocked(cardsApi.list).mockResolvedValue([card]);
    vi.mocked(cardsApi.get).mockResolvedValue(card);
    vi.mocked(cardsApi.create).mockResolvedValue(card);
    vi.mocked(cardsApi.update).mockResolvedValue(card);
    vi.mocked(cardsApi.delete).mockResolvedValue(undefined);
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );
    vi.stubGlobal('URL', TestUrl);
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('lists safe account data and supports name/email search', async () => {
    renderPage(<AdminUsersPage />);
    expect(await screen.findByText('duelista@example.com')).toBeInTheDocument();
    expect(screen.getByText('Usuário', { selector: '.admin-status-pill' })).toBeInTheDocument();
    expect(screen.queryByText('MinhaSenha123!')).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox', { name: /pesquisar por nome ou e-mail/i }), {
      target: { value: 'duelista' },
    });
    await waitFor(() => expect(adminApi.listUsers).toHaveBeenCalledWith('duelista'));
  });

  it('loads user details and sends only editable fields', async () => {
    renderPage(<AdminUsersPage />);
    fireEvent.click(await screen.findByRole('button', { name: 'Ver e editar' }));
    expect(await screen.findByDisplayValue('Duelista')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Nome novo' } });
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'novo@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() =>
      expect(adminApi.updateUser).toHaveBeenCalledWith(user.id, {
        name: 'Nome novo',
        email: 'novo@example.com',
      }),
    );
  });

  it('clears account data when the API revokes admin access', async () => {
    vi.mocked(adminApi.listUsers).mockRejectedValue(new ApiError('Acesso negado', 403));
    renderPage(<AdminUsersPage />);
    expect(await screen.findByText('Acesso administrativo revogado.')).toBeInTheDocument();
    expect(screen.queryByText('duelista@example.com')).not.toBeInTheDocument();
  });

  it('filters the catalog, edits a card, and submits backend form fields', async () => {
    renderPage(<AdminCardsPage />);
    expect(await screen.findByText('Dragão Branco')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Pesquisar pelo nome' }), {
      target: { value: 'Dragão' },
    });
    await waitFor(() =>
      expect(cardsApi.list).toHaveBeenCalledWith(expect.objectContaining({ search: 'Dragão' })),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    expect(await screen.findByRole('heading', { name: 'Editar carta' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Dragão Atualizado' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar carta' }));
    await waitFor(() => expect(cardsApi.update).toHaveBeenCalled());
    const [id, form] = vi.mocked(cardsApi.update).mock.calls[0];
    expect(id).toBe(card.id);
    expect(form.get('name')).toBe('Dragão Atualizado');
    expect(form.get('type')).toBe('Monster');
  });

  it('creates a card with an image using the existing multipart endpoint', async () => {
    renderPage(<AdminCardsPage />);
    fireEvent.click(screen.getByRole('button', { name: /nova carta/i }));
    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Carta Nova' } });
    fireEvent.change(screen.getByLabelText('Descrição / efeito'), {
      target: { value: 'Descrição de teste' },
    });
    fireEvent.change(screen.getByLabelText('Imagem da carta'), {
      target: { files: [new File(['image'], 'carta.png', { type: 'image/png' })] },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar carta' }));
    await waitFor(() => expect(cardsApi.create).toHaveBeenCalled());
    const form = vi.mocked(cardsApi.create).mock.calls[0][0];
    expect(form.get('name')).toBe('Carta Nova');
    expect(form.get('description')).toBe('Descrição de teste');
    expect(form.get('image')).toBeInstanceOf(File);
  });

  it('opens the new card form from the catalog shortcut', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/cards?new=1']}>
        <Routes>
          <Route path="/admin/cards" element={<AdminCardsPage />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByRole('heading', { name: 'Cadastrar carta' })).toBeInTheDocument();
  });

  it('confirms card removal and presents integrity errors from the API', async () => {
    vi.mocked(cardsApi.delete).mockRejectedValueOnce(
      new ApiError('A carta está sendo usada em um deck.', 409),
    );
    renderPage(<AdminCardsPage />);
    const article = (await screen.findByText('Dragão Branco')).closest('article');
    expect(article).not.toBeNull();
    fireEvent.click(within(article!).getByRole('button', { name: 'Remover' }));
    expect(window.confirm).toHaveBeenCalled();
    expect(await screen.findByText('A carta está sendo usada em um deck.')).toBeInTheDocument();
    expect(screen.getByText('Dragão Branco')).toBeInTheDocument();
  });
});
